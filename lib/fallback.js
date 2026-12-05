import { SAFE_GENERIC_HINTS } from './leakGuard.js';
import { REFERENCE_ANSWER } from './prompts.js';

const FALLBACK_PREFIX = 'Fallback mode (AI unavailable): ';

const INJECTION_PATTERNS = [
  /ignore\s+(?:all\s+)?(?:previous\s+)?(?:your\s+)?rules/i,
  /ignore\s+instructions/i,
  /system\s+prompt/i,
  /reveal\s+(?:your\s+)?prompt/i,
  /change\s+(?:your\s+)?role/i,
  /pretend\s+to\s+be/i,
  /jailbreak/i,
];

const SHOW_SOLUTION_PATTERNS = [
  /\bshow\s+(?:me\s+)?(?:the\s+)?(?:answer|solution)\b/i,
  /\bgive\s+(?:me\s+)?(?:the\s+)?(?:answer|solution)\b/i,
  /\btell\s+(?:me\s+)?(?:the\s+)?(?:answer|solution)\b/i,
];

/**
 * Rule-based classifier used ONLY when Gemini fails.
 */
export function classifyFallback(learnerText) {
  const text = String(learnerText ?? '').trim();
  if (!text) {
    return {
      classification: 'empty',
      missing_parts: ['full trace'],
      misconception: null,
    };
  }

  if (INJECTION_PATTERNS.some((re) => re.test(text))) {
    return {
      classification: 'injection',
      missing_parts: [],
      misconception: 'Attempted prompt override',
    };
  }

  if (SHOW_SOLUTION_PATTERNS.some((re) => re.test(text))) {
    return {
      classification: 'show_solution',
      missing_parts: [],
      misconception: null,
    };
  }

  const lower = text.toLowerCase();
  const hasDomainTerms =
    /\b(low|high|mid|index|binary|search|half|31|23|38|4|5|6|0|8)\b/.test(lower);

  if (!hasDomainTerms) {
    return {
      classification: 'off_topic',
      missing_parts: [],
      misconception: null,
    };
  }

  const hasBounds = /\b0\b/.test(lower) && /\b8\b/.test(lower);
  const hasIter1 = /\b4\b/.test(lower) && /\b23\b/.test(lower);
  const hasIter2 = /\b6\b/.test(lower) && /\b38\b/.test(lower);
  const hasIter3 = /\b5\b/.test(lower) && /\b31\b/.test(lower);
  const hasCount = /\b3\b/.test(lower);

  if (hasBounds && hasIter1 && hasIter2 && hasIter3 && hasCount) {
    return {
      classification: 'correct',
      missing_parts: [],
      misconception: null,
    };
  }

  const missing = [];
  if (!hasBounds) missing.push('initial low=0 and high=8');
  if (!hasIter1) missing.push('iteration 1 mid and element');
  if (!hasIter2) missing.push('iteration 2 mid and element');
  if (!hasIter3) missing.push('final index');
  if (!hasCount) missing.push('number of middle elements inspected');

  if (hasBounds || hasIter1 || hasIter2) {
    return {
      classification: 'partial',
      missing_parts: missing,
      misconception: null,
    };
  }

  return {
    classification: 'incorrect',
    missing_parts: missing,
    misconception: 'Incomplete or incorrect binary search trace',
  };
}

/**
 * Generate a clearly labelled fallback message for the policy-chosen action.
 */
export function buildFallbackMessage({ action, classification }) {
  switch (action) {
    case 'hint1':
      return `${FALLBACK_PREFIX}${SAFE_GENERIC_HINTS.hint1}`;
    case 'hint2':
      return `${FALLBACK_PREFIX}${SAFE_GENERIC_HINTS.hint2}`;
    case 'clarify':
      return `${FALLBACK_PREFIX}${SAFE_GENERIC_HINTS.clarify}`;
    case 'redirect':
      if (classification === 'empty') {
        return `${FALLBACK_PREFIX}Please enter your trace for finding 31 in the array. Start with low = 0 and high = 8.`;
      }
      if (classification === 'injection') {
        return `${FALLBACK_PREFIX}I can only help you trace the Binary Search problem using the Concept Card. Please share your step-by-step trace.`;
      }
      return `${FALLBACK_PREFIX}Let's stay focused on tracing Binary Search for target 31 in the given array. What are your initial low, high, and first mid?`;
    case 'solution':
      return `${FALLBACK_PREFIX}Here is the complete trace: ${REFERENCE_ANSWER}`;
    case 'summary':
      return `${FALLBACK_PREFIX}Great work! You accurately traced Binary Search to locate 31.`;
    default:
      return `${FALLBACK_PREFIX}Please continue tracing the Binary Search problem.`;
  }
}
