import { buildSystemPrompt, buildUserPrompt, buildSummaryPrompt } from './prompts.js';

const DEFAULT_GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const DEFAULT_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || process.env.GEMINI_TIMEOUT_MS) || 20000;

export const TUTOR_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['classification', 'missing_parts', 'misconception', 'message'],
  properties: {
    classification: {
      type: 'STRING',
      enum: [
        'correct',
        'partial',
        'incorrect',
        'conceptual_question',
        'off_topic',
        'injection',
        'empty',
        'show_solution',
      ],
    },
    missing_parts: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    misconception: {
      type: 'STRING',
      nullable: true,
    },
    wantsClarification: {
      type: 'BOOLEAN',
    },
    message: {
      type: 'STRING',
    },
  },
};

export const SUMMARY_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['summary', 'nextStep'],
  properties: {
    summary: { type: 'STRING' },
    nextStep: { type: 'STRING' },
  },
};

const VALID_CLASSIFICATIONS = new Set([
  'correct',
  'partial',
  'incorrect',
  'conceptual_question',
  'off_topic',
  'injection',
  'empty',
  'show_solution',
]);

async function callGroq({ systemPrompt, userPrompt, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: DEFAULT_GROQ_MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `${systemPrompt}\n\nIMPORTANT: Return ONLY a single valid JSON object with the exact required keys:\n- For turn evaluation: {"classification":"correct|partial|incorrect|conceptual_question|off_topic|injection|empty|show_solution","missing_parts":[],"misconception":null,"wantsClarification":false,"message":"..."}\n- For summary evaluation: {"summary":"...","nextStep":"..."}`,
          },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Groq API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const rawText = data?.choices?.[0]?.message?.content;
    if (!rawText) {
      throw new Error('Empty response from Groq');
    }

    return JSON.parse(rawText);
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini({ systemPrompt, userPrompt, responseSchema, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Gemini API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Empty response from Gemini');
    }

    return JSON.parse(rawText);
  } finally {
    clearTimeout(timer);
  }
}

function getProviderOrder() {
  const preferred = (process.env.AI_PROVIDER || 'groq').toLowerCase();
  if (preferred === 'gemini') {
    return [
      { name: 'gemini', fn: callGemini },
      { name: 'groq', fn: callGroq },
    ];
  }
  return [
    { name: 'groq', fn: callGroq },
    { name: 'gemini', fn: callGemini },
  ];
}

export async function callWithFailover({ systemPrompt, userPrompt, responseSchema, validateFn }) {
  const providers = getProviderOrder();
  const errors = [];

  for (const provider of providers) {
    try {
      const parsed = await provider.fn({ systemPrompt, userPrompt, responseSchema });
      if (validateFn(parsed)) {
        return { parsed, provider: provider.name };
      }
      errors.push(`${provider.name}: invalid JSON schema`);
    } catch (err) {
      errors.push(`${provider.name}: ${err.message}`);
    }
  }

  throw new Error(`All AI providers failed (${errors.join(' | ')})`);
}

function isValidTurnResponse(parsed) {
  return (
    parsed &&
    typeof parsed.classification === 'string' &&
    VALID_CLASSIFICATIONS.has(parsed.classification) &&
    typeof parsed.message === 'string' &&
    parsed.message.trim().length > 0
  );
}

function isValidSummaryResponse(parsed) {
  return (
    parsed &&
    typeof parsed.summary === 'string' &&
    parsed.summary.trim().length > 0 &&
    typeof parsed.nextStep === 'string' &&
    parsed.nextStep.trim().length > 0
  );
}

/**
 * Responsibility 1: Reasoning Analyzer
 * Classifies the learner's explanation and identifies missing steps and misconceptions.
 */
export async function analyzeReasoning({ learnerText, state, extraInstruction = '' }) {
  const result = await evaluateTurn({ learnerText, state, extraInstruction });
  return {
    classification: result.classification,
    missing_parts: result.missing_parts,
    misconception: result.misconception,
    wantsClarification: result.wantsClarification,
  };
}

/**
 * Responsibility 2: Personalized AI Teacher
 * Produces a Socratic hint, neutral clarification, or redirect tailored to the learner's misconception and history.
 */
export async function generatePersonalizedHint({ learnerText, state, extraInstruction = '' }) {
  const result = await evaluateTurn({ learnerText, state, extraInstruction });
  return result.message;
}

/**
 * Combined Analyzer + Teacher turn evaluation with Groq primary & Gemini failover.
 */
export async function evaluateTurn({ learnerText, state, extraInstruction = '' }) {
  const baseSystem = buildSystemPrompt({
    turn: state.turn,
    hintsUsed: state.hintsUsed,
    clarifyUsed: state.clarifyUsed,
    history: state.history,
  });
  const systemPrompt = extraInstruction
    ? `${baseSystem}\n\nADDITIONAL CONSTRAINT:\n${extraInstruction}`
    : baseSystem;
  const userPrompt = buildUserPrompt(learnerText);

  const { parsed } = await callWithFailover({
    systemPrompt,
    userPrompt,
    responseSchema: TUTOR_RESPONSE_SCHEMA,
    validateFn: isValidTurnResponse,
  });

  return {
    classification: parsed.classification,
    missing_parts: Array.isArray(parsed.missing_parts) ? parsed.missing_parts : [],
    misconception: parsed.misconception ?? null,
    message: parsed.message,
    wantsClarification: Boolean(parsed.wantsClarification),
  };
}

/**
 * Responsibility 3: Understanding Evaluator
 * Generates an evidence-based summary reason and one next-step recommendation.
 */
export async function evaluateUnderstanding({ label, outcome, history }) {
  const prompt = buildSummaryPrompt({ label, outcome, history });
  const { parsed } = await callWithFailover({
    systemPrompt:
      'You are ThinkPath AI Understanding Evaluator. Follow the Concept Card only. Return ONLY JSON with keys "summary" and "nextStep".',
    userPrompt: prompt,
    responseSchema: SUMMARY_RESPONSE_SCHEMA,
    validateFn: isValidSummaryResponse,
  });

  return {
    summary: parsed.summary,
    nextStep: parsed.nextStep,
  };
}

export const generateSummaryWithModel = evaluateUnderstanding;
