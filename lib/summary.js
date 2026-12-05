/**
 * Assign the official understanding label purely in server code.
 * - no hint = Demonstrated Understanding (clarification does NOT lower the label)
 * - hint = Developing
 * - solution = Getting Started
 */
export function assignUnderstandingLabel({ outcome, hintsUsed }) {
  if (outcome === 'solved') {
    return hintsUsed === 0 ? 'Demonstrated Understanding' : 'Developing';
  }
  return 'Getting Started';
}

/**
 * Deterministic fallback summary & one next-step recommendation if model summary is unavailable.
 */
export function buildDeterministicSummary({ label, outcome, history }) {
  if (label === 'Demonstrated Understanding') {
    return {
      summary:
        'You accurately traced initial bounds, each mid index and comparison, range updates, final index, and middle elements inspected without needing any hints.',
      nextStep:
        'Trace a binary search on the same array where the target is absent (for example, target 25) to practice the low > high termination condition.',
    };
  }

  if (label === 'Developing') {
    const lastMissing = history
      .slice()
      .reverse()
      .find((h) => Array.isArray(h.missing_parts) && h.missing_parts.length > 0)?.missing_parts;
    const focus =
      lastMissing && lastMissing.length > 0 ? lastMissing.join(', ') : 'range updates after each comparison';
    return {
      summary:
        'You solved the trace after receiving guided hints, demonstrating emerging understanding of how the search range narrows.',
      nextStep: `Practice writing out ${focus} independently on a new sorted array without hints.`,
    };
  }

  const reason =
    outcome === 'show_solution'
      ? 'You requested the reference solution before completing the full trace on your own.'
      : 'The 3-turn limit was reached before the full Binary Search trace was completed.';

  return {
    summary: reason,
    nextStep:
      'Review how mid = floor((low + high) / 2) and low = mid + 1 / high = mid - 1 work on a smaller 5-element sorted array.',
  };
}

/**
 * Build the final summary & nextStep, using the model when available and falling back cleanly.
 */
export async function buildRunSummary({ label, outcome, history, modelClient, isFallback }) {
  if (!isFallback && modelClient && typeof modelClient.generateSummaryWithModel === 'function') {
    try {
      const result = await modelClient.generateSummaryWithModel({ label, outcome, history });
      if (result?.summary && result?.nextStep) {
        return result;
      }
    } catch {
      // Fall back to deterministic summary if summary call fails
    }
  }
  return buildDeterministicSummary({ label, outcome, history });
}
