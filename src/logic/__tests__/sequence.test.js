import { describe, it, expect } from 'vitest';
import { generateSequence } from '../sequence.js';

describe('generateSequence', () => {
  it('returns an array of the correct length', () => {
    const seq = generateSequence(5, 4);
    expect(seq).toHaveLength(5);
  });

  it('returns an empty array when length is 0', () => {
    expect(generateSequence(0, 5)).toEqual([]);
  });

  it('returns a single-element array when length is 1', () => {
    const seq = generateSequence(1, 3);
    expect(seq).toHaveLength(1);
    expect(seq[0]).toBeGreaterThanOrEqual(0);
    expect(seq[0]).toBeLessThan(3);
  });

  it('all IDs are within range [0, houseCount)', () => {
    const houseCount = 4;
    const seq = generateSequence(20, houseCount);
    for (const id of seq) {
      expect(id).toBeGreaterThanOrEqual(0);
      expect(id).toBeLessThan(houseCount);
    }
  });

  it('has no immediate repeats', () => {
    for (let trial = 0; trial < 100; trial++) {
      const seq = generateSequence(5, 6);
      for (let i = 1; i < seq.length; i++) {
        expect(seq[i]).not.toBe(seq[i - 1]);
      }
    }
  });

  it('works with houseCount = 2 and long sequences', () => {
    const seq = generateSequence(10, 2);
    expect(seq).toHaveLength(10);
    for (let i = 1; i < seq.length; i++) {
      expect(seq[i]).not.toBe(seq[i - 1]);
    }
    // With 2 houses, values alternate between 0 and 1
    for (const id of seq) {
      expect(id === 0 || id === 1).toBe(true);
    }
  });

  it('throws when houseCount is 1 and length > 1', () => {
    expect(() => generateSequence(2, 1)).toThrow();
  });

  it('works with houseCount = 1 and length = 1', () => {
    const seq = generateSequence(1, 1);
    expect(seq).toEqual([0]);
  });

  it('produces uniform distribution (statistical)', () => {
    const counts = [0, 0, 0];
    for (let trial = 0; trial < 3000; trial++) {
      const seq = generateSequence(1, 3);
      counts[seq[0]]++;
    }
    // Each bucket should be roughly 1000 (±200)
    for (const c of counts) {
      expect(c).toBeGreaterThan(700);
      expect(c).toBeLessThan(1300);
    }
  });
});
