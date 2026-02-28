export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 720;
export const TICK_MS = 1000 / 60;
export const MAX_MISTAKES = 2;

export const LS_KEYS = {
  bestScore: 'kraken_bestScore',
  highestLevel: 'kraken_highestLevel',
  audioPrefs: 'kraken_audioPrefs',
  tutorialSeen: 'kraken_tutorialSeen',
  cinematicsSeen: 'kraken_cinematicsSeen',
};

export const SCENES = {
  MENU: 'menu',
  CINEMATIC: 'cinematic',
  LEVEL_INTRO: 'levelIntro',
  SHOW: 'show',
  ATTEMPT: 'attempt',
  RESULT: 'result',
  GAME_OVER: 'gameOver',
};

/**
 * Cinematic trigger IDs — maps game events to story file triggers.
 */
export const CINEMATIC_TRIGGERS = {
  BEFORE_LEVEL_1: 'before-level-1',
  BEFORE_LEVEL_2: 'before-level-2',
  BEFORE_LEVEL_3: 'before-level-3',
  BEFORE_LEVEL_4: 'before-level-4',
  BEFORE_LEVEL_5: 'before-level-5',
  BEFORE_LEVEL_6: 'before-level-6',
  AFTER_LEVEL_3: 'after-level-3',
  AFTER_FIRST_GAME_OVER: 'after-first-game-over',
  BEFORE_FINAL_LEVEL: 'before-final-level',
  AFTER_ALL_LEVELS: 'after-all-levels',
};

export const ASSET_KEYS = {
  KRAKEN_IDLE: 'kraken-idle',
  KRAKEN_SMASH: 'kraken-smash',
  HOUSE_WOOD: 'house-wood',
  HOUSE_STONE: 'house-stone',
  HOUSE_TOWER: 'house-tower',
  OCEAN: 'ocean',
  SHORE: 'shore',
  BTN_START: 'btn-start',
  PANEL: 'panel',
};

export const SFX_KEYS = {
  SPLASH: 'splash',
  SLAM: 'tentacle-slam',
  CRACK: 'wood-crack',
  CHIME: 'success-chime',
  BUZZER: 'error-buzzer',
  CLICK: 'ui-click',
  FANFARE: 'level-fanfare',
  PIP: 'show-pip',
};
