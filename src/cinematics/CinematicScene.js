import { CinematicEngine } from './CinematicEngine.js';
import { CinematicRenderer } from './CinematicRenderer.js';

/**
 * CinematicScene — a scene-compatible wrapper that combines the
 * CinematicEngine (state machine) with CinematicRenderer (drawing).
 *
 * Register this with SceneManager and transition to it with:
 *   sceneManager.replace('cinematic', { trigger: 'before-level-1', onComplete: () => {...} })
 *
 * Scenes never import systems directly; they receive references via enter().
 */
export class CinematicScene {
  constructor() {
    this.engine = new CinematicEngine();
    this.renderer = new CinematicRenderer();

    /** @type {import('../game.js').Game|null} Set by SceneManager.register */
    this.game = null;

    /** Track hold state for skip */
    this._holdTimer = 0;
    this._holdThreshold = 500; // ms to consider a "hold"
    this._isHolding = false;
    this._pointerDown = false;
    this._pointerDownTime = 0;
    this._inputCleanup = null;
  }

  /**
   * Scene interface — enter. Start the cinematic.
   * @param {{ trigger: string, onComplete?: Function }} data
   */
  enter(data) {
    if (!data || !data.trigger) {
      console.warn('[CinematicScene] No trigger provided');
      if (data && data.onComplete) data.onComplete();
      return;
    }

    const success = this.engine.start(data.trigger, () => {
      if (data.onComplete) {
        data.onComplete();
      }
    });

    if (!success) {
      console.warn(`[CinematicScene] No story found for trigger "${data.trigger}"`);
      if (data.onComplete) data.onComplete();
      return;
    }

    // Register for input events
    if (this.game && this.game.input) {
      this._inputCleanup = this.game.input.onInput((event) => this.onInput(event));
    }
  }

  /**
   * Scene interface — exit.
   */
  exit() {
    this.engine.exit();
    this._pointerDown = false;
    this._isHolding = false;
    if (this._inputCleanup) {
      this._inputCleanup();
      this._inputCleanup = null;
    }
  }

  /**
   * Scene interface — update.
   * @param {number} dt - Delta time in ms
   */
  update(dt) {
    // Handle hold detection
    if (this._pointerDown) {
      this._holdTimer += dt;
      if (this._holdTimer >= this._holdThreshold && !this._isHolding) {
        this._isHolding = true;
        this.engine.handleHoldStart();
      }
    }

    this.engine.update(dt);
  }

  /**
   * Scene interface — render.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} _alpha - Interpolation factor (unused for cinematics)
   */
  render(ctx, _alpha) {
    const state = this.engine.getRenderState();
    if (state) {
      this.renderer.draw(ctx, state);
    }
  }

  /**
   * Handle input events from the Input system.
   * @param {{type: string, x: number, y: number}} event
   */
  onInput(event) {
    if (event.type === 'down') {
      this.onPointerDown(event.x, event.y);
    } else if (event.type === 'up') {
      this.onPointerUp(event.x, event.y);
    }
  }

  /**
   * Handle pointer down (touch start / mouse down).
   * @param {number} _x
   * @param {number} _y
   */
  onPointerDown(_x, _y) {
    this._pointerDown = true;
    this._pointerDownTime = performance.now();
    this._holdTimer = 0;
    this._isHolding = false;
  }

  /**
   * Handle pointer up (touch end / mouse up).
   * @param {number} _x
   * @param {number} _y
   */
  onPointerUp(_x, _y) {
    if (this._isHolding) {
      this.engine.handleHoldEnd();
    } else {
      // Short tap — advance
      this.engine.handleTap();
    }
    this._pointerDown = false;
    this._isHolding = false;
    this._holdTimer = 0;
  }
}
