/**
 * storyRegistry.js — Central registry for all story content.
 *
 * Stores raw markdown strings keyed by trigger ID.
 * Stories are loaded at boot and parsed on demand by the CinematicEngine.
 * This module is pure data — no side effects.
 */

/**
 * @typedef {Object} StoryEntry
 * @property {string} trigger  - When this story plays
 * @property {string} markdown - Raw markdown content
 */

/** @type {Map<string, string>} trigger → raw markdown */
const registry = new Map();

/**
 * Register a story's raw markdown content under its trigger key.
 * @param {string} trigger - e.g. 'before-level-1'
 * @param {string} markdown - Raw markdown file content
 */
export function registerStory(trigger, markdown) {
  registry.set(trigger, markdown);
}

/**
 * Register multiple stories at once.
 * @param {Array<{trigger: string, markdown: string}>} stories
 */
export function registerStories(stories) {
  for (const { trigger, markdown } of stories) {
    registry.set(trigger, markdown);
  }
}

/**
 * Retrieve a story's raw markdown by its trigger key.
 * @param {string} trigger
 * @returns {string|null}
 */
export function getStoryMarkdown(trigger) {
  return registry.get(trigger) || null;
}

/**
 * Check if a story exists for a given trigger.
 * @param {string} trigger
 * @returns {boolean}
 */
export function hasStory(trigger) {
  return registry.has(trigger);
}

/**
 * Get all registered trigger keys.
 * @returns {string[]}
 */
export function getAllTriggers() {
  return Array.from(registry.keys());
}

/**
 * Clear all registered stories (useful for testing).
 */
export function clearRegistry() {
  registry.clear();
}
