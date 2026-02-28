import { describe, it, expect } from 'vitest';
import { getDifficultyConfig } from '../difficulty.js';

describe('getDifficultyConfig', () => {
  it('Level 1 matches canonical table', () => {
    expect(getDifficultyConfig(1)).toEqual({
      houseCount: 3,
      sequenceLength: 1,
      showTimeMs: 1500,
      distractors: false,
    });
  });

  it('Level 2 matches canonical table', () => {
    expect(getDifficultyConfig(2)).toEqual({
      houseCount: 3,
      sequenceLength: 2,
      showTimeMs: 1500,
      distractors: false,
    });
  });

  it('Level 3 matches canonical table', () => {
    expect(getDifficultyConfig(3)).toEqual({
      houseCount: 4,
      sequenceLength: 3,
      showTimeMs: 1200,
      distractors: false,
    });
  });

  it('Level 4 matches canonical table', () => {
    expect(getDifficultyConfig(4)).toEqual({
      houseCount: 5,
      sequenceLength: 3,
      showTimeMs: 1000,
      distractors: true,
    });
  });

  it('Level 5 matches canonical table', () => {
    expect(getDifficultyConfig(5)).toEqual({
      houseCount: 5,
      sequenceLength: 4,
      showTimeMs: 1000,
      distractors: true,
    });
  });

  it('Level 6+ caps at max values', () => {
    expect(getDifficultyConfig(6)).toEqual({
      houseCount: 6,
      sequenceLength: 5,
      showTimeMs: 800,
      distractors: true,
    });
  });

  it('showTimeMs never drops below 800', () => {
    for (let level = 1; level <= 100; level++) {
      const config = getDifficultyConfig(level);
      expect(config.showTimeMs).toBeGreaterThanOrEqual(800);
    }
  });

  it('sequenceLength never exceeds 5', () => {
    for (let level = 1; level <= 100; level++) {
      expect(getDifficultyConfig(level).sequenceLength).toBeLessThanOrEqual(5);
    }
  });

  it('houseCount never exceeds 6', () => {
    for (let level = 1; level <= 100; level++) {
      expect(getDifficultyConfig(level).houseCount).toBeLessThanOrEqual(6);
    }
  });

  it('difficulty generally increases monotonically', () => {
    for (let level = 2; level <= 20; level++) {
      const prev = getDifficultyConfig(level - 1);
      const curr = getDifficultyConfig(level);
      // At least one axis should not decrease
      const atLeastOneIncreased =
        curr.houseCount >= prev.houseCount ||
        curr.sequenceLength >= prev.sequenceLength ||
        curr.showTimeMs <= prev.showTimeMs ||
        (curr.distractors && !prev.distractors);
      expect(atLeastOneIncreased).toBe(true);
    }
  });

  it('Level 100 does not crash', () => {
    expect(() => getDifficultyConfig(100)).not.toThrow();
    const config = getDifficultyConfig(100);
    expect(config.houseCount).toBe(6);
    expect(config.sequenceLength).toBe(5);
    expect(config.showTimeMs).toBe(800);
    expect(config.distractors).toBe(true);
  });
});
