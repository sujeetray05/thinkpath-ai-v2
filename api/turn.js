import {
  createInitialState,
  resetState,
  getSessionState,
  saveSessionState,
  signState,
  verifyState,
  isFreshRunTurn,
  recordRunTurn,
} from '../lib/state.js';
import { decidePolicy } from '../lib/policy.js';
import { enforceLeakGuard } from '../lib/leakGuard.js';
import { classifyFallback, buildFallbackMessage } from '../lib/fallback.js';
import { assignUnderstandingLabel, buildRunSummary } from '../lib/summary.js';
import { REFERENCE_ANSWER, REFERENCE_WALKTHROUGH } from '../lib/prompts.js';
import * as defaultModelClient from '../lib/model.js';

function loadStateFromRequest(body) {
  if (body?.stateToken) {
    return { state: verifyState(body.stateToken), useSessionStore: false };
  }
  if (body?.sessionId) {
    return { state: getSessionState(body.sessionId), useSessionStore: true };
  }
  return { state: createInitialState(), useSessionStore: false };
}

function persistState(state, { useSessionStore, sessionId }) {
  if (useSessionStore && sessionId) {
    saveSessionState(sessionId, state);
  }
  return signState(state);
}

/**
 * Factory for POST /api/turn handler (supports dependency injection of modelClient for testing).
 */
export function createTurnHandler({ modelClient = defaultModelClient } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method Not Allowed' });
      return;
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const action = body.action || 'turn';
    const sessionId = body.sessionId;

    // Handle Start New Run reset
    if (action === 'reset') {
      const fresh = resetState(sessionId);
      const stateToken = signState(fresh);
      res.status(200).json({
        message: 'New run started.',
        messageType: 'reset',
        turn: fresh.turn,
        hintsUsed: fresh.hintsUsed,
        clarifyUsed: fresh.clarifyUsed,
        status: fresh.status,
        label: fresh.understandingLabel,
        summary: null,
        nextStep: null,
        walkthrough: null,
        isFallback: false,
        stateToken,
      });
      return;
    }

    let state;
    let useSessionStore = false;
    try {
      const loaded = loadStateFromRequest(body);
      state = loaded.state;
      useSessionStore = loaded.useSessionStore;
    } catch {
      res.status(400).json({ error: 'Invalid session state' });
      return;
    }

    // Reject replayed older tokens within the running server process
    if (body?.stateToken && !isFreshRunTurn(state.runId, state.turn)) {
      res.status(400).json({ error: 'Stale or replayed session token' });
      return;
    }

    // Reject any request after the run has ended
    if (state.status !== 'active' || state.turn >= 3) {
      res.status(400).json({
        message: 'This run has already ended. Please start a new run.',
        messageType: 'rejected',
        turn: state.turn,
        hintsUsed: state.hintsUsed,
        clarifyUsed: state.clarifyUsed,
        status: state.status,
        label: state.understandingLabel,
        summary: null,
        nextStep: null,
        isFallback: false,
        stateToken: signState(state),
      });
      return;
    }

    const isShowSolutionButton = action === 'show_solution';
    const learnerText = String(body.message ?? '');
    let isFallback = false;
    let modelResult;

    if (isShowSolutionButton) {
      modelResult = {
        classification: 'show_solution',
        missing_parts: [],
        misconception: null,
        message: `Here is the complete trace: ${REFERENCE_ANSWER}`,
        wantsClarification: false,
      };
    } else if (!learnerText.trim()) {
      modelResult = {
        classification: 'empty',
        missing_parts: ['full trace'],
        misconception: null,
        message:
          'Your message was empty. Please explain your Binary Search trace starting with low = 0 and high = 8.',
        wantsClarification: false,
      };
    } else {
      try {
        modelResult = await modelClient.evaluateTurn({ learnerText, state });
      } catch {
        isFallback = true;
        modelResult = classifyFallback(learnerText);
      }
    }

    const decision = decidePolicy({
      state,
      classification: modelResult.classification,
      isShowSolutionButton,
      wantsClarification: Boolean(modelResult.wantsClarification),
    });

    if (!decision.allowed) {
      res.status(decision.statusCode || 400).json({
        message: 'This run has already ended. Please start a new run.',
        messageType: 'rejected',
        turn: state.turn,
        hintsUsed: state.hintsUsed,
        clarifyUsed: state.clarifyUsed,
        status: state.status,
        label: state.understandingLabel,
        summary: null,
        nextStep: null,
        isFallback: false,
        stateToken: signState(state),
      });
      return;
    }

    let finalMessage;
    if (isFallback) {
      finalMessage = buildFallbackMessage({
        action: decision.action,
        classification: modelResult.classification,
      });
    } else if (decision.action === 'solution') {
      finalMessage = `Here is the complete trace: ${REFERENCE_ANSWER}`;
    } else if (decision.action === 'redirect') {
      if (modelResult.classification === 'injection') {
        finalMessage =
          "Let's stay focused on our Binary Search exercise. Explain your reasoning using the array on the whiteboard.";
      } else if (modelResult.classification === 'conceptual_question') {
        finalMessage =
          modelResult.message ||
          'Great question! Check the Official Concept Card on the whiteboard for the core Binary Search rules, then try tracing the first step on the array.';
      } else {
        finalMessage =
          modelResult.message ||
          "Let's stay focused on our Binary Search exercise. Explain your reasoning using the array on the whiteboard.";
      }
    } else if (['hint1', 'hint2', 'clarify'].includes(decision.action)) {
      const guarded = await enforceLeakGuard({
        text: modelResult.message,
        action: decision.action,
        regenerateFn: async () => {
          const regen = await modelClient.evaluateTurn({
            learnerText,
            state,
            extraInstruction:
              'CRITICAL: Your previous hint leaked the answer. Do NOT mention index 5, mid=5, the sequence 4, 6, 5, or 3 middle elements.',
          });
          return regen.message;
        },
      });
      finalMessage = guarded.message;
    } else {
      finalMessage = modelResult.message;
    }

    const updatedHistory = [
      ...state.history,
      {
        turn: decision.nextTurn,
        learnerText,
        classification: modelResult.classification,
        missing_parts: modelResult.missing_parts || [],
        misconception: modelResult.misconception ?? null,
        action: decision.action,
        tutorMessage: finalMessage,
      },
    ];

    let summaryText = null;
    let nextStepText = null;
    let finalLabel = decision.understandingLabel;

    if (decision.nextStatus === 'completed') {
      finalLabel = assignUnderstandingLabel({
        outcome: decision.outcome,
        hintsUsed: decision.nextHintsUsed,
      });
      const summaryObj = await buildRunSummary({
        label: finalLabel,
        outcome: decision.outcome,
        history: updatedHistory,
        modelClient,
        isFallback,
      });
      summaryText = summaryObj.summary;
      nextStepText = summaryObj.nextStep;
    }

    const nextState = {
      runId: state.runId,
      turn: decision.nextTurn,
      hintsUsed: decision.nextHintsUsed,
      clarifyUsed: decision.nextClarifyUsed,
      status: decision.nextStatus,
      history: updatedHistory,
      understandingLabel: finalLabel,
    };

    recordRunTurn(nextState.runId, nextState.turn);
    const stateToken = persistState(nextState, { useSessionStore, sessionId });

    res.status(200).json({
      message: finalMessage,
      messageType: decision.messageType,
      turn: nextState.turn,
      hintsUsed: nextState.hintsUsed,
      clarifyUsed: nextState.clarifyUsed,
      status: nextState.status,
      label: nextState.understandingLabel,
      summary: summaryText,
      nextStep: nextStepText,
      walkthrough: decision.action === 'solution' ? REFERENCE_WALKTHROUGH : null,
      isFallback,
      stateToken,
    });
  };
}

export default createTurnHandler();
