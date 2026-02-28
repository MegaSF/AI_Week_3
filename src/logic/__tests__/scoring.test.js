import { describe, it, expect } from 'vitest';
import { calculateScore, isNewBestScore } from '../scoring.js';

describe('calculateScore', () => {
  it('basic calculation: level 1, 0 mistakes, 0 streak', () => {
    expect(calculateScore(1, 0, 0)).toBe(100);
  });

  it('applies mistake penalty', () => {
    expect(calculateScore(1, 1, 0)).toBe(50);
  });

  it('applies streak bonus', () => {
    expect(calculateScore(1, 0, 2)).toBe(150);
  });

  it('combines level, mistakes, and streak', () => {
    // level 3: base=300, penalty=1*50=50, bonus=4*25=100 → 350
    expect(calculateScore(3, 1, 4)).toBe(350);
  });

  it('never returns a negative score', () => {
    // level 1: base=100, penalty=10*50=500 → should clamp to 0
    expect(calculateScore(1, 10, 0)).toBe(0);
  });

  it('handles high levels', () => {
    expect(calculateScore(100, 0, 0)).toBe(10000);
  });
});

describe('isNewBestScore', () => {
  it('returns true when current exceeds best', () => {
    expect(isNewBestScore(500, 400)).toBe(true);
  });

  it('returns false when current equals best', () => {
    expect(isNewBestScore(400, 400)).toBe(false);
  });

  it('returns false when current is less than best', () => {
    expect(isNewBestScore(300, 400)).toBe(false);
  });

  it('handles zero best score', () => {
    expect(isNewBestScore(1, 0)).toBe(true);
  });

  it('handles both zero', () => {
    expect(isNewBestScore(0, 0)).toBe(false);
  });
});
