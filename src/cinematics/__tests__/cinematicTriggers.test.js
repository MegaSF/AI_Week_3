import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getCinematicForLevel,
  getCinematicAfterLevel,
  getCinematicForGameOver,
  getCinematicForVictory,
  getCinematicForFinalLevel,
  markCinematicSeen,
  hasSeen,
  resetCinematicsSeen,
} from '../../cinematics/cinematicTriggers.js';
import { CINEMATIC_TRIGGERS } from '../../utils/constants.js';

// Mock localStorage for Node environment
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] ?? null),
    setItem: vi.fn((key, value) => { store[key] = value; }),
    removeItem: vi.fn((key) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
  };
})();

Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock });

describe('cinematicTriggers', () => {
  beforeEach(() => {
    localStorageMock.clear();
    resetCinematicsSeen();
  });

  describe('getCinematicForLevel', () => {
    it('returns trigger for level 1', () => {
      expect(getCinematicForLevel(1)).toBe(CINEMATIC_TRIGGERS.BEFORE_LEVEL_1);
    });

    it('returns trigger for level 2', () => {
      expect(getCinematicForLevel(2)).toBe(CINEMATIC_TRIGGERS.BEFORE_LEVEL_2);
    });

    it('returns trigger for level 3', () => {
      expect(getCinematicForLevel(3)).toBe(CINEMATIC_TRIGGERS.BEFORE_LEVEL_3);
    });

    it('returns trigger for level 4', () => {
      expect(getCinematicForLevel(4)).toBe(CINEMATIC_TRIGGERS.BEFORE_LEVEL_4);
    });

    it('returns trigger for level 5', () => {
      expect(getCinematicForLevel(5)).toBe(CINEMATIC_TRIGGERS.BEFORE_LEVEL_5);
    });

    it('returns trigger for level 6', () => {
      expect(getCinematicForLevel(6)).toBe(CINEMATIC_TRIGGERS.BEFORE_LEVEL_6);
    });

    it('returns null for levels beyond 6', () => {
      expect(getCinematicForLevel(7)).toBeNull();
      expect(getCinematicForLevel(10)).toBeNull();
    });

    it('returns null after cinematic has been seen', () => {
      const trigger = getCinematicForLevel(1);
      markCinematicSeen(trigger);
      expect(getCinematicForLevel(1)).toBeNull();
    });

    it('returns trigger when forceReplay is true even if seen', () => {
      const trigger = getCinematicForLevel(1);
      markCinematicSeen(trigger);
      expect(getCinematicForLevel(1, { forceReplay: true })).toBe(trigger);
    });
  });

  describe('getCinematicAfterLevel', () => {
    it('returns trigger after level 3', () => {
      expect(getCinematicAfterLevel(3)).toBe(CINEMATIC_TRIGGERS.AFTER_LEVEL_3);
    });

    it('returns null for other levels', () => {
      expect(getCinematicAfterLevel(1)).toBeNull();
      expect(getCinematicAfterLevel(2)).toBeNull();
      expect(getCinematicAfterLevel(4)).toBeNull();
    });

    it('returns null if already seen', () => {
      markCinematicSeen(CINEMATIC_TRIGGERS.AFTER_LEVEL_3);
      expect(getCinematicAfterLevel(3)).toBeNull();
    });
  });

  describe('getCinematicForGameOver', () => {
    it('returns game over trigger', () => {
      expect(getCinematicForGameOver()).toBe(CINEMATIC_TRIGGERS.AFTER_FIRST_GAME_OVER);
    });

    it('returns null if already seen', () => {
      markCinematicSeen(CINEMATIC_TRIGGERS.AFTER_FIRST_GAME_OVER);
      expect(getCinematicForGameOver()).toBeNull();
    });
  });

  describe('getCinematicForVictory', () => {
    it('returns victory trigger', () => {
      expect(getCinematicForVictory()).toBe(CINEMATIC_TRIGGERS.AFTER_ALL_LEVELS);
    });

    it('returns null if already seen', () => {
      markCinematicSeen(CINEMATIC_TRIGGERS.AFTER_ALL_LEVELS);
      expect(getCinematicForVictory()).toBeNull();
    });
  });

  describe('getCinematicForFinalLevel', () => {
    it('returns trigger when current level is max level', () => {
      expect(getCinematicForFinalLevel(6, 6)).toBe(CINEMATIC_TRIGGERS.BEFORE_FINAL_LEVEL);
    });

    it('returns null when current level is not max', () => {
      expect(getCinematicForFinalLevel(6, 3)).toBeNull();
    });

    it('returns null if already seen', () => {
      markCinematicSeen(CINEMATIC_TRIGGERS.BEFORE_FINAL_LEVEL);
      expect(getCinematicForFinalLevel(6, 6)).toBeNull();
    });
  });

  describe('hasSeen / markCinematicSeen / resetCinematicsSeen', () => {
    it('hasSeen returns false for unseen trigger', () => {
      expect(hasSeen('some-trigger')).toBe(false);
    });

    it('hasSeen returns true after marking', () => {
      markCinematicSeen('some-trigger');
      expect(hasSeen('some-trigger')).toBe(true);
    });

    it('reset clears all seen markers', () => {
      markCinematicSeen('a');
      markCinematicSeen('b');
      resetCinematicsSeen();
      expect(hasSeen('a')).toBe(false);
      expect(hasSeen('b')).toBe(false);
    });

    it('multiple marks do not duplicate', () => {
      markCinematicSeen('a');
      markCinematicSeen('a');
      markCinematicSeen('a');
      // Should still work correctly
      expect(hasSeen('a')).toBe(true);
    });
  });
});
