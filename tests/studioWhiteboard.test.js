import { describe, it, expect } from 'vitest';
import {
  buildValidatedWhiteboard,
  generateBinarySearchSteps,
  generateLinearSearchSteps,
  generateSortingSteps,
  generateStackSteps,
  generateQueueSteps,
} from '../lib/whiteboardEngine.js';

describe('AI Live Whiteboard Engine', () => {
  it('validates visualType and returns null for unknown types', () => {
    expect(buildValidatedWhiteboard(null)).toBeNull();
    expect(buildValidatedWhiteboard({ visualType: 'unknown_algo' })).toBeNull();
  });

  it('generates mathematically accurate Binary Search steps', () => {
    const steps = generateBinarySearchSteps([4, 9, 15, 22, 30, 41], 22);
    expect(steps.length).toBeGreaterThan(0);
    const last = steps[steps.length - 1];
    expect(last.pointers.mid).toBe(3);
    expect(last.elements[3]).toBe(22);
  });

  it('never reveals the protected Guided Classroom exercise [3,8,12,17,23,31,38,42,56] target 31', () => {
    const steps = generateBinarySearchSteps([3, 8, 12, 17, 23, 31, 38, 42, 56], 31);
    expect(steps[0].elements).not.toEqual([3, 8, 12, 17, 23, 31, 38, 42, 56]);
  });

  it('generates Linear Search, Sorting, Stack, and Queue steps', () => {
    expect(generateLinearSearchSteps([10, 20, 30], 20).length).toBe(2);
    const sortSteps = generateSortingSteps([5, 2, 8]);
    expect(sortSteps[sortSteps.length - 1].elements).toEqual([2, 5, 8]);
    expect(generateStackSteps().length).toBe(3);
    expect(generateQueueSteps().length).toBe(3);
  });
});
