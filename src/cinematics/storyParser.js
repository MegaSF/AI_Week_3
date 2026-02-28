/**
 * storyParser.js — Pure-function parser for story markdown files.
 *
 * Parses the structured markdown format used in /story/*.md into
 * a data structure the CinematicEngine can consume. No side effects,
 * no DOM, no browser APIs — just string → data.
 */

/**
 * @typedef {Object} StoryMeta
 * @property {string} id        - Unique story slug
 * @property {string} character  - Primary character name
 * @property {string} setting    - Setting description
 * @property {'slow'|'medium'|'fast'} pace - Pacing preset
 * @property {string} trigger    - When this cinematic plays
 */

/**
 * @typedef {Object} StoryBeat
 * @property {number} index     - Beat number (1-based)
 * @property {string} text      - Dialogue or narration
 * @property {string} speaker   - Character ID or 'narrator'
 * @property {'calm'|'excited'|'angry'|'sad'|'mysterious'} mood
 * @property {number} duration  - Display duration in ms
 */

/**
 * @typedef {Object} ParsedStory
 * @property {StoryMeta} meta
 * @property {StoryBeat[]} beats
 */

/**
 * Parse front-matter block (between --- delimiters) into key-value pairs.
 * @param {string} block - Raw front-matter text
 * @returns {Record<string, string>}
 */
function parseFrontMatter(block) {
  const result = {};
  const lines = block.split('\n');
  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim();
    if (key && value) {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Parse a single beat section into a StoryBeat object.
 * @param {string} section - Raw beat text (after ## heading)
 * @param {number} index   - Beat number
 * @returns {StoryBeat}
 */
function parseBeat(section, index) {
  const beat = {
    index,
    text: '',
    speaker: 'narrator',
    mood: 'calm',
    duration: 3000,
  };

  const lines = section.split('\n');
  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const rawValue = line.slice(colonIdx + 1).trim();
    // Strip surrounding quotes
    const value = rawValue.replace(/^["']|["']$/g, '');

    switch (key) {
      case 'text':
        beat.text = value;
        break;
      case 'speaker':
        beat.speaker = value;
        break;
      case 'mood':
        beat.mood = value;
        break;
      case 'duration':
        beat.duration = parseInt(value, 10) || 3000;
        break;
    }
  }

  return beat;
}

/**
 * Parse a complete story markdown string into structured data.
 * @param {string} markdown - Raw markdown content
 * @returns {ParsedStory}
 */
export function parseStory(markdown) {
  // Extract front-matter
  const fmMatch = markdown.match(/^---\n([\s\S]*?)\n---/);
  const meta = fmMatch
    ? parseFrontMatter(fmMatch[1])
    : { id: 'unknown', character: 'Unknown', setting: '', pace: 'medium', trigger: '' };

  // Split by ## Beat headings
  const beatSections = markdown.split(/## Beat \d+/);
  // First element is everything before the first beat (front-matter + preamble)
  beatSections.shift();

  const beats = beatSections.map((section, i) => parseBeat(section, i + 1));

  return {
    meta: {
      id: meta.id || 'unknown',
      character: meta.character || 'Unknown',
      setting: meta.setting || '',
      pace: meta.pace || 'medium',
      trigger: meta.trigger || '',
    },
    beats,
  };
}

/**
 * Get the pace multiplier for beat durations.
 * @param {'slow'|'medium'|'fast'} pace
 * @returns {number}
 */
export function getPaceMultiplier(pace) {
  switch (pace) {
    case 'slow':
      return 1.2;
    case 'fast':
      return 0.75;
    case 'medium':
    default:
      return 1.0;
  }
}

/**
 * Validate that a parsed story has the minimum required structure.
 * @param {ParsedStory} story
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateStory(story) {
  const errors = [];

  if (!story.meta.id || story.meta.id === 'unknown') {
    errors.push('Missing story id in front-matter');
  }
  if (!story.beats || story.beats.length === 0) {
    errors.push('Story has no beats');
  }
  for (const beat of story.beats) {
    if (!beat.text) {
      errors.push(`Beat ${beat.index} has no text`);
    }
    if (beat.duration < 500) {
      errors.push(`Beat ${beat.index} duration too short (${beat.duration}ms)`);
    }
  }

  return { valid: errors.length === 0, errors };
}
