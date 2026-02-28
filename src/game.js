import { TICK_MS } from './utils/constants.js';

/**
 * SceneManager — manages a stack of scenes with replace/push/pop.
 */
class SceneManager {
  constructor(game) {
    this.game = game;
    this.scenes = new Map();
    this.current = null;
    this._currentName = null;
  }

  /**
   * Register a scene by name. Sets scene.game reference.
   */
  register(name, scene) {
    scene.game = this.game;
    this.scenes.set(name, scene);
  }

  /**
   * Replace the current scene. Calls exit() on old, enter(data) on new.
   */
  replace(name, data) {
    if (this.current && typeof this.current.exit === 'function') {
      this.current.exit();
    }
    const scene = this.scenes.get(name);
    if (!scene) {
      console.error(`Scene "${name}" not registered.`);
      return;
    }
    this.current = scene;
    this._currentName = name;
    if (typeof scene.enter === 'function') {
      scene.enter(data);
    }
  }

  /**
   * Alias for replace — push a new scene (no stack in this simple impl).
   */
  push(name, data) {
    this.replace(name, data);
  }

  /**
   * Pop (no-op in single-scene model, goes to menu as fallback).
   */
  pop() {
    this.replace('menu');
  }
}

/**
 * Game — main game controller with fixed-timestep loop.
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.sceneManager = new SceneManager(this);

    // Systems — wired by main.js
    this.renderer = null;
    this.input = null;
    this.audio = null;
    this.assets = null;
    this.music = null;

    // Loop state
    this._running = false;
    this._lastTime = 0;
    this._accumulator = 0;
    this._rafId = null;
  }

  /**
   * Start the game loop.
   */
  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._accumulator = 0;
    this._tick = this._tick.bind(this);
    this._rafId = requestAnimationFrame(this._tick);
  }

  /**
   * Stop the game loop.
   */
  stop() {
    this._running = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /**
   * Main loop — fixed timestep update, variable render with alpha interpolation.
   */
  _tick(now) {
    if (!this._running) return;
    this._rafId = requestAnimationFrame(this._tick);

    let frameTime = now - this._lastTime;
    this._lastTime = now;

    // Clamp max frame time to avoid spiral of death
    if (frameTime > 250) frameTime = 250;

    this._accumulator += frameTime;

    const scene = this.sceneManager.current;

    // Fixed-timestep updates
    while (this._accumulator >= TICK_MS) {
      if (scene && typeof scene.update === 'function') {
        scene.update(TICK_MS);
      }
      this._accumulator -= TICK_MS;
    }

    // Render with interpolation alpha
    const alpha = this._accumulator / TICK_MS;

    if (this.renderer) {
      this.renderer.beginFrame();
      this.renderer.clear();
    }

    if (scene && typeof scene.render === 'function') {
      const ctx = this.renderer ? this.renderer.ctx : this.canvas.getContext('2d');
      scene.render(ctx, alpha);
    }

    if (this.renderer) {
      this.renderer.endFrame();
    }
  }
}
