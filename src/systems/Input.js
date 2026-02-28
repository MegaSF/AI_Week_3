import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../utils/constants.js';

export class Input {
  /** @type {HTMLCanvasElement} */
  #canvas;
  /** @type {Array<function({type: string, x: number, y: number}): void>} */
  #subscribers = [];
  /** @type {AbortController} */
  #abort;

  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.#canvas = canvas;
    this.#abort = new AbortController();
    const opts = { signal: this.#abort.signal };

    // ---- pointer events ----
    canvas.addEventListener('pointerdown', (e) => this.#handlePointer('down', e), opts);
    canvas.addEventListener('pointerup', (e) => this.#handlePointer('up', e), opts);
    canvas.addEventListener('pointermove', (e) => this.#handlePointer('move', e), opts);

    // prevent default for touch so the page doesn't scroll / zoom
    canvas.addEventListener(
      'touchstart',
      (e) => e.preventDefault(),
      { ...opts, passive: false },
    );
    canvas.addEventListener(
      'touchmove',
      (e) => e.preventDefault(),
      { ...opts, passive: false },
    );

    // ---- keyboard shortcuts ----
    window.addEventListener('keydown', (e) => this.#handleKey(e), opts);
  }

  /**
   * Register a callback for input events.
   * Returns a cleanup function that removes the callback.
   * @param {function({type: string, x: number, y: number}): void} cb
   * @returns {function(): void} cleanup
   */
  onInput(cb) {
    this.#subscribers.push(cb);
    return () => {
      const idx = this.#subscribers.indexOf(cb);
      if (idx !== -1) this.#subscribers.splice(idx, 1);
    };
  }

  /** Remove all event listeners. */
  destroy() {
    this.#abort.abort();
    this.#subscribers.length = 0;
  }

  // ---- private helpers ----

  /**
   * Normalise a pointer event's coordinates into game-space (0-CANVAS_WIDTH, 0-CANVAS_HEIGHT).
   * @param {'down'|'up'|'move'} type
   * @param {PointerEvent} e
   */
  #handlePointer(type, e) {
    const rect = this.#canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    this.#emit({ type, x, y });
  }

  /**
   * Handle keyboard shortcuts.
   * @param {KeyboardEvent} e
   */
  #handleKey(e) {
    if (e.key === 'm' || e.key === 'M') {
      this.#emit({ type: 'mute', x: -1, y: -1 });
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.#emit({ type: 'down', x: -1, y: -1 });
    }
  }

  /**
   * Broadcast an event to all subscribers.
   * @param {{type: string, x: number, y: number}} event
   */
  #emit(event) {
    for (const cb of this.#subscribers) {
      cb(event);
    }
  }
}
