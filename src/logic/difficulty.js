/**
 * Get difficulty configuration for a given level.
 * Uses lookup tables for levels 1-6 with clamped defaults for levels 7+.
 *
 * Canonical table:
 *   Level 1: { houseCount: 3, sequenceLength: 1, showTimeMs: 1500, distractors: false }
 *   Level 2: { houseCount: 3, sequenceLength: 2, showTimeMs: 1500, distractors: false }
 *   Level 3: { houseCount: 4, sequenceLength: 3, showTimeMs: 1200, distractors: false }
 *   Level 4: { houseCount: 5, sequenceLength: 3, showTimeMs: 1000, distractors: true  }
 *   Level 5: { houseCount: 5, sequenceLength: 4, showTimeMs: 1000, distractors: true  }
 *   Level 6+:{ houseCount: 6, sequenceLength: 5, showTimeMs: 800,  distractors: true  }
 *
 * @param {number} level - Current level (1-based).
 * @returns {{ houseCount: number, sequenceLength: number, showTimeMs: number, distractors: boolean }}
 */
export function getDifficultyConfig(level) {
  const l = Math.max(1, Math.floor(level));

  // houseCount: 3 @ L1-2, 4 @ L3, 5 @ L4-5, 6 @ L6+
  const houseCount = Math.min(
    l <= 2 ? 3 : l <= 3 ? 4 : l <= 5 ? 5 : 6,
    6,
  );

  // sequenceLength: 1,2,3,3,4,5 then caps at 5
  const seqTable = [1, 2, 3, 3, 4, 5];
  const sequenceLength = l <= 6 ? seqTable[l - 1] : 5;

  // showTimeMs: 1500,1500,1200,1000,1000,800 then caps at 800
  const timeTable = [1500, 1500, 1200, 1000, 1000, 800];
  const showTimeMs = l <= 6 ? timeTable[l - 1] : 800;

  // distractors enabled at level 4+
  const distractors = l >= 4;

  return { houseCount, sequenceLength, showTimeMs, distractors };
}
