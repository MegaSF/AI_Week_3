/**
 * cinematicTriggers.js — Smart cinematic trigger logic.
 *
 * Pure-function module that determines WHEN to show cinematics
 * based on game state. This keeps trigger logic out of scenes
 * and makes it testable in isolation.
 */

import { CINEMATIC_TRIGGERS } from '../utils/constants.js';

/** localStorage key for tracking which cinematics have been seen */
const LS_CINEMATICS_SEEN = 'kraken_cinematicsSeen';

/**
 * Get the cinematic trigger for a level start, if any.
 * Returns null if no cinematic should play (already seen or none available).
 *
 * @param {number} level - Level about to start (1-based)
 * @param {Object} [options]
 * @param {boolean} [options.forceReplay=false] - Show even if already seen
 * @returns {string|null} Trigger ID or null
 */
export function getCinematicForLevel(level, options = {}) {
  const { forceReplay = false } = options;

  const triggerMap = {
    1: CINEMATIC_TRIGGERS.BEFORE_LEVEL_1,
    2: CINEMATIC_TRIGGERS.BEFORE_LEVEL_2,
    3: CINEMATIC_TRIGGERS.BEFORE_LEVEL_3,
    4: CINEMATIC_TRIGGERS.BEFORE_LEVEL_4,
    5: CINEMATIC_TRIGGERS.BEFORE_LEVEL_5,
    6: CINEMATIC_TRIGGERS.BEFORE_LEVEL_6,
  };

  const trigger = triggerMap[level] || null;
  if (!trigger) return null;

  if (!forceReplay && hasSeen(trigger)) return null;
  return trigger;
}

/**
 * Get the cinematic trigger for a level completion event, if any.
 *
 * @param {number} completedLevel - Level just completed
 * @param {Object} [options]
 * @param {boolean} [options.forceReplay=false]
 * @returns {string|null}
 */
export function getCinematicAfterLevel(completedLevel, options = {}) {
  const { forceReplay = false } = options;

  const triggerMap = {
    3: CINEMATIC_TRIGGERS.AFTER_LEVEL_3,
  };

  const trigger = triggerMap[completedLevel] || null;
  if (!trigger) return null;

  if (!forceReplay && hasSeen(trigger)) return null;
  return trigger;
}

/**
 * Get the cinematic trigger for a game over event.
 *
 * @param {Object} [options]
 * @param {boolean} [options.forceReplay=false]
 * @returns {string|null}
 */
export function getCinematicForGameOver(options = {}) {
  const { forceReplay = false } = options;
  const trigger = CINEMATIC_TRIGGERS.AFTER_FIRST_GAME_OVER;

  if (!forceReplay && hasSeen(trigger)) return null;
  return trigger;
}

/**
 * Get the cinematic trigger for beating all levels.
 *
 * @param {Object} [options]
 * @param {boolean} [options.forceReplay=false]
 * @returns {string|null}
 */
export function getCinematicForVictory(options = {}) {
  const { forceReplay = false } = options;
  const trigger = CINEMATIC_TRIGGERS.AFTER_ALL_LEVELS;

  if (!forceReplay && hasSeen(trigger)) return null;
  return trigger;
}

/**
 * Get the cinematic trigger for the final level intro.
 *
 * @param {number} maxLevel
 * @param {number} currentLevel
 * @param {Object} [options]
 * @param {boolean} [options.forceReplay=false]
 * @returns {string|null}
 */
export function getCinematicForFinalLevel(maxLevel, currentLevel, options = {}) {
  const { forceReplay = false } = options;

  if (currentLevel !== maxLevel) return null;

  const trigger = CINEMATIC_TRIGGERS.BEFORE_FINAL_LEVEL;
  if (!forceReplay && hasSeen(trigger)) return null;
  return trigger;
}

/**
 * Mark a cinematic as seen in localStorage.
 * @param {string} trigger
 */
export function markCinematicSeen(trigger) {
  const seen = getSeenSet();
  seen.add(trigger);
  try {
    localStorage.setItem(LS_CINEMATICS_SEEN, JSON.stringify([...seen]));
  } catch {
    // localStorage unavailable — silently fail
  }
}

/**
 * Check if a cinematic has been seen.
 * @param {string} trigger
 * @returns {boolean}
 */
export function hasSeen(trigger) {
  return getSeenSet().has(trigger);
}

/**
 * Reset all cinematic-seen tracking (for testing or "replay stories" feature).
 */
export function resetCinematicsSeen() {
  try {
    localStorage.removeItem(LS_CINEMATICS_SEEN);
  } catch {
    // silently fail
  }
}

/**
 * Get the Set of seen cinematic triggers from localStorage.
 * @returns {Set<string>}
 */
function getSeenSet() {
  try {
    const raw = localStorage.getItem(LS_CINEMATICS_SEEN);
    if (raw) {
      return new Set(JSON.parse(raw));
    }
  } catch {
    // corrupted data — start fresh
  }
  return new Set();
}
