import { Game } from './game.js';
import { Renderer } from './systems/Renderer.js';
import { Input } from './systems/Input.js';
import { Audio } from './systems/Audio.js';
import { AssetLoader } from './systems/AssetLoader.js';
import { MusicEngine } from './systems/MusicEngine.js';
import { MenuScene } from './scenes/MenuScene.js';
import { LevelIntroScene } from './scenes/LevelIntroScene.js';
import { ShowScene } from './scenes/ShowScene.js';
import { AttemptScene } from './scenes/AttemptScene.js';
import { ResultScene } from './scenes/ResultScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { SCENES } from './utils/constants.js';
import { CinematicScene } from './cinematics/CinematicScene.js';
import { loadAllStories } from './cinematics/storyLoader.js';
import assetManifest from './assets-manifest.json';

const canvas = document.getElementById('game-canvas');
const game = new Game(canvas);

// Wire systems
game.renderer = new Renderer(canvas);
game.input = new Input(canvas);
game.audio = new Audio();
game.assets = new AssetLoader();
game.music = new MusicEngine(game.audio);

// Register all scenes
game.sceneManager.register(SCENES.MENU, new MenuScene(game));
game.sceneManager.register(SCENES.LEVEL_INTRO, new LevelIntroScene(game));
game.sceneManager.register(SCENES.SHOW, new ShowScene(game));
game.sceneManager.register(SCENES.ATTEMPT, new AttemptScene(game));
game.sceneManager.register(SCENES.RESULT, new ResultScene(game));
game.sceneManager.register(SCENES.GAME_OVER, new GameOverScene(game));
game.sceneManager.register(SCENES.CINEMATIC, new CinematicScene());

// Init audio, load assets, then start
async function init() {
  game.audio.init();
  game.music.init();
  game.renderer.resize();
  window.addEventListener('resize', () => game.renderer.resize());

  // Load story files and assets in parallel
  const [, storyCount] = await Promise.all([
    game.assets.load(assetManifest).catch((e) =>
      console.warn('Asset loading completed with errors:', e)
    ),
    loadAllStories().catch(() => 0),
  ]);
  console.log(`[Main] Loaded ${storyCount || 0} story files`);

  // Start at menu
  game.sceneManager.replace(SCENES.MENU);
  game.start();
}

init();

export { game };
