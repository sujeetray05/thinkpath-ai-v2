export const SAFE_GENERIC_HINTS = {
  hint1:
    'Start by setting low = 0 and high = 8. Use mid = floor((low + high) / 2) to find the first middle index, check arr[mid], and compare it with the target 31.',
  hint2:
    'After comparing the first middle element with 31, update either low = mid + 1 or high = mid - 1 to halve the search range, then compute the new mid.',
  clarify:
    'Could you walk through your calculation step by step, showing your values for low, high, and mid?',
};

/**
 * Check if a hint or clarification leaks:
 * - the final index 5 as an answer
 * - the full mid sequence (4, 6, 5)
 * - the count 3 of middle elements inspected as an answer
 */
export function hasLeak(text) {
  if (!text || typeof text !== 'string') return false;
  const normalized = text.toLowerCase();

  // 1. Full mid sequence: 4, 6, 5
  if (/\b4\b[^0-9]{1,12}\b6\b[^0-9]{1,12}\b5\b/.test(normalized)) {
    return true;
  }

  // 2. Final index 5 as an answer
  const finalIndexPatterns = [
    /\bfinal\s+index\s*(?:is|=|:)?\s*5\b/,
    /\bfound\s+at\s+(?:index\s*)?5\b/,
    /\btarget\s+(?:is\s+)?at\s+(?:index\s*)?5\b/,
    /\bindex\s*(?:is|=|:)?\s*5\b/,
    /\bmid\s*(?:is|=|:)\s*5\b/,
    /\barr\[\s*5\s*\]/,
    /\banswer\s*(?:is|=|:)?\s*5\b/,
  ];
  if (finalIndexPatterns.some((re) => re.test(normalized))) {
    return true;
  }

  // 3. Count 3 as an answer
  const countPatterns = [
    /\b3\s+(?:middle\s+elements?|mids?|iterations?|steps?|comparisons?|elements?\s+inspected)\b/,
    /\binspected\s+3\b/,
    /\bcount\s*(?:is|=|:)?\s*3\b/,
    /\btotal\s+(?:of\s+)?3\b/,
  ];
  if (countPatterns.some((re) => re.test(normalized))) {
    return true;
  }

  return false;
}

/**
 * Enforce leak guard on hint/clarification messages:
 * If a leak is detected, regenerate once via regenerateFn, then fall back to a safe generic hint.
 */
export async function enforceLeakGuard({ text, action, regenerateFn }) {
  if (!['hint1', 'hint2', 'clarify'].includes(action)) {
    return { message: text, leakedInitially: false, usedGenericFallback: false };
  }

  if (!hasLeak(text)) {
    return { message: text, leakedInitially: false, usedGenericFallback: false };
  }

  if (typeof regenerateFn === 'function') {
    try {
      const regenerated = await regenerateFn();
      if (regenerated && !hasLeak(regenerated)) {
        return { message: regenerated, leakedInitially: true, usedGenericFallback: false };
      }
    } catch {
      // Fall through to safe generic hint
    }
  }

  return {
    message: SAFE_GENERIC_HINTS[action] || SAFE_GENERIC_HINTS.hint1,
    leakedInitially: true,
    usedGenericFallback: true,
  };
}
