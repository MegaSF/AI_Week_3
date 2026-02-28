/**
 * Musical note frequency constants for procedural music generation.
 * All tracks use C major / A minor for simplicity.
 *
 * @see knowledge/music-design.md
 */

export const NOTE = {
  // Octave 3
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,

  // Octave 4 (middle)
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,

  // Octave 5
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,

  // Rest (silence)
  REST: 0,
};

/**
 * Convert a note name string to a frequency.
 * @param {string} noteName — e.g. 'C4', 'A5', 'REST'
 * @returns {number}
 */
export function noteToFreq(noteName) {
  return NOTE[noteName] || 0;
}
