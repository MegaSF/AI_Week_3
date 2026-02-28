/**
 * storyLoader.js — Loads story markdown files and registers them.
 *
 * Uses Vite's import.meta.glob to discover story files at build time,
 * then fetches and registers them in the storyRegistry.
 * This keeps the story content out of the JS bundle and loads on demand.
 */

import { registerStory } from './storyRegistry.js';
import { parseStory } from './storyParser.js';

/**
 * Story file manifest — maps trigger IDs to file paths.
 * This avoids dynamic discovery and keeps the mapping explicit.
 */
const STORY_FILES = {
  'before-level-1': '/story/01-kraken-awakens.md',
  'before-level-2': '/story/02-old-fisherman.md',
  'before-level-3': '/story/03-village-elder.md',
  'before-level-4': '/story/04-brave-child.md',
  'before-level-5': '/story/05-sea-witch.md',
  'before-level-6': '/story/06-lighthouse-keeper.md',
  'after-level-3': '/story/07-pirate-queen.md',
  'after-first-game-over': '/story/08-krakenor-dream.md',
  'before-final-level': '/story/09-coral-spirit.md',
  'after-all-levels': '/story/10-epilogue.md',
};

/**
 * Load all story markdown files and register them in the registry.
 * Fetches each .md file, registers it by trigger key.
 * Gracefully handles fetch failures (story just won't be available).
 *
 * @returns {Promise<number>} Number of stories successfully loaded
 */
export async function loadAllStories() {
  const entries = Object.entries(STORY_FILES);
  let loaded = 0;

  await Promise.all(
    entries.map(async ([trigger, path]) => {
      try {
        const response = await fetch(path);
        if (!response.ok) {
          console.warn(`[StoryLoader] Failed to fetch ${path}: ${response.status}`);
          return;
        }
        const markdown = await response.text();

        // Validate the parsed result
        const parsed = parseStory(markdown);
        if (parsed.beats.length === 0) {
          console.warn(`[StoryLoader] ${path} has no beats, skipping`);
          return;
        }

        registerStory(trigger, markdown);
        loaded++;
      } catch (err) {
        console.warn(`[StoryLoader] Error loading ${path}:`, err);
      }
    }),
  );

  return loaded;
}

/**
 * Load a single story by trigger key (lazy loading).
 * @param {string} trigger
 * @returns {Promise<boolean>} true if loaded successfully
 */
export async function loadStory(trigger) {
  const path = STORY_FILES[trigger];
  if (!path) return false;

  try {
    const response = await fetch(path);
    if (!response.ok) return false;
    const markdown = await response.text();
    registerStory(trigger, markdown);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get the list of all available story triggers.
 * @returns {string[]}
 */
export function getAvailableStoryTriggers() {
  return Object.keys(STORY_FILES);
}
