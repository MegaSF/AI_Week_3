/**
 * Cinematics module — barrel export.
 *
 * This is the public API for the cinematics system.
 * Other modules should import from here, not from internal files.
 */

export { CinematicScene } from './CinematicScene.js';
export { CinematicEngine } from './CinematicEngine.js';
export { CinematicRenderer } from './CinematicRenderer.js';
export { parseStory, validateStory, getPaceMultiplier } from './storyParser.js';
export {
  registerStory,
  registerStories,
  getStoryMarkdown,
  hasStory,
  getAllTriggers,
  clearRegistry,
} from './storyRegistry.js';
export { loadAllStories, loadStory, getAvailableStoryTriggers } from './storyLoader.js';
export {
  getCinematicForLevel,
  getCinematicAfterLevel,
  getCinematicForGameOver,
  getCinematicForVictory,
  getCinematicForFinalLevel,
  markCinematicSeen,
  hasSeen,
  resetCinematicsSeen,
} from './cinematicTriggers.js';
