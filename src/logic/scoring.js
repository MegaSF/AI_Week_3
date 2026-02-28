/**
 * Calculate score for a round.
 * @param {number} level - Current level (1-based).
 * @param {number} mistakes - Number of mistakes made.
 * @param {number} streak - Consecutive correct answers.
 * @returns {number} Non-negative score.
 */
export function calculateScore(level, mistakes, streak) {
  const base = level * 100;
  const penalty = mistakes * 50;
  const bonus = streak * 25;
  return Math.max(0, base - penalty + bonus);
}

/**
 * Check if a score beats the current best.
 * @param {number} currentTotal - Player's current total score.
 * @param {number} bestScore - Previous best score.
 * @returns {boolean} True if currentTotal exceeds bestScore.
 */
export function isNewBestScore(currentTotal, bestScore) {
  return currentTotal > bestScore;
}
