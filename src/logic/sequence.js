/**
 * Generate a random sequence of house IDs for the memory game.
 * @param {number} length - Number of IDs in the sequence.
 * @param {number} houseCount - Total number of houses (IDs range 0..houseCount-1).
 * @returns {number[]} Array of house IDs with no immediate repeats.
 */
export function generateSequence(length, houseCount) {
  if (length === 0) return [];
  if (houseCount < 1) throw new Error('houseCount must be at least 1');
  if (houseCount === 1 && length > 1) {
    throw new Error(
      'Cannot generate sequence of length > 1 with only 1 house (no-repeat constraint)'
    );
  }

  const seq = [];
  for (let i = 0; i < length; i++) {
    let id;
    do {
      id = Math.floor(Math.random() * houseCount);
    } while (i > 0 && id === seq[i - 1]);
    seq.push(id);
  }
  return seq;
}
