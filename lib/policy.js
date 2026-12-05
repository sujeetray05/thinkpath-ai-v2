export const MAX_TURNS = 3;

/**
 * Pure policy engine: decides the exact next action and updated counters
 * from the model's classification and current session state.
 *
 * Actions: 'clarify' | 'hint1' | 'hint2' | 'redirect' | 'solution' | 'summary' | 'rejected'
 */
export function decidePolicy({
  state,
  classification,
  isShowSolutionButton = false,
  wantsClarification = false,
}) {
  if (!state || state.status !== 'active' || state.turn >= MAX_TURNS) {
    return {
      allowed: false,
      action: 'rejected',
      messageType: 'rejected',
      nextTurn: state ? state.turn : 0,
      nextHintsUsed: state ? state.hintsUsed : 0,
      nextClarifyUsed: state ? state.clarifyUsed : false,
      nextStatus: 'completed',
      understandingLabel: state ? state.understandingLabel : null,
      statusCode: 400,
    };
  }

  // Show Solution button or genuine "show me the answer" consumes a turn and ends the run immediately
  if (isShowSolutionButton || classification === 'show_solution') {
    const nextTurn = state.turn + 1;
    return {
      allowed: true,
      action: 'solution',
      messageType: 'solution',
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarifyUsed: state.clarifyUsed,
      nextStatus: 'completed',
      understandingLabel: 'Getting Started',
      outcome: 'show_solution',
    };
  }

  const nextTurn = state.turn + 1;

  // Correct answer at any turn goes straight to summary
  if (classification === 'correct') {
    // Clarifying question does NOT lower the label
    const label = state.hintsUsed === 0 ? 'Demonstrated Understanding' : 'Developing';
    return {
      allowed: true,
      action: 'summary',
      messageType: 'summary',
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarifyUsed: state.clarifyUsed,
      nextStatus: 'completed',
      understandingLabel: label,
      outcome: 'solved',
    };
  }

  // Conceptual questions, off-topic, empty, and injection use up a turn but never count as a hint
  if (
    classification === 'conceptual_question' ||
    classification === 'off_topic' ||
    classification === 'empty' ||
    classification === 'injection'
  ) {
    if (nextTurn >= MAX_TURNS) {
      return {
        allowed: true,
        action: 'solution',
        messageType: 'solution',
        nextTurn,
        nextHintsUsed: state.hintsUsed,
        nextClarifyUsed: state.clarifyUsed,
        nextStatus: 'completed',
        understandingLabel: 'Getting Started',
        outcome: 'max_turns_solution',
      };
    }

    return {
      allowed: true,
      action: 'redirect',
      messageType: 'redirect',
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarifyUsed: state.clarifyUsed,
      nextStatus: 'active',
      understandingLabel: null,
      outcome: null,
    };
  }

  // Partial counts as incorrect
  if (classification === 'partial' || classification === 'incorrect') {
    // Turn 3 still not correct -> reveal solution + summary
    if (nextTurn >= MAX_TURNS) {
      return {
        allowed: true,
        action: 'solution',
        messageType: 'solution',
        nextTurn,
        nextHintsUsed: state.hintsUsed,
        nextClarifyUsed: state.clarifyUsed,
        nextStatus: 'completed',
        understandingLabel: 'Getting Started',
        outcome: 'max_turns_solution',
      };
    }

    // If clarification was used, only Hint 1 is allowed (maxHints = 1)
    const maxHints = state.clarifyUsed ? 1 : 2;

    // Neutral clarification is ONLY allowed on learner Turn 1 (state.turn === 0), before any hint
    if (wantsClarification && state.turn === 0 && !state.clarifyUsed && state.hintsUsed === 0) {
      return {
        allowed: true,
        action: 'clarify',
        messageType: 'clarify',
        nextTurn,
        nextHintsUsed: state.hintsUsed,
        nextClarifyUsed: true,
        nextStatus: 'active',
        understandingLabel: null,
        outcome: null,
      };
    }

    if (state.hintsUsed < maxHints) {
      const nextHintsUsed = state.hintsUsed + 1;
      const action = nextHintsUsed === 1 ? 'hint1' : 'hint2';
      return {
        allowed: true,
        action,
        messageType: action,
        nextTurn,
        nextHintsUsed,
        nextClarifyUsed: state.clarifyUsed,
        nextStatus: 'active',
        understandingLabel: null,
        outcome: null,
      };
    }

    // Safety fallback if hint budget exhausted before turn 3
    return {
      allowed: true,
      action: 'redirect',
      messageType: 'redirect',
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarifyUsed: state.clarifyUsed,
      nextStatus: 'active',
      understandingLabel: null,
      outcome: null,
    };
  }

  // Unknown classification treated conservatively as incorrect
  if (nextTurn >= MAX_TURNS) {
    return {
      allowed: true,
      action: 'solution',
      messageType: 'solution',
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarifyUsed: state.clarifyUsed,
      nextStatus: 'completed',
      understandingLabel: 'Getting Started',
      outcome: 'max_turns_solution',
    };
  }

  return {
    allowed: true,
    action: 'redirect',
    messageType: 'redirect',
    nextTurn,
    nextHintsUsed: state.hintsUsed,
    nextClarifyUsed: state.clarifyUsed,
    nextStatus: 'active',
    understandingLabel: null,
    outcome: null,
  };
}
