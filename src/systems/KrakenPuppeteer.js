import { lerp } from '../utils/helpers.js';

/**
 * @typedef {'idle'|'move'|'aim'|'smash'|'wait'|'highlight'|'clearHighlights'|'callback'} CommandType
 */

/**
 * @typedef {object} PuppeteerCommand
 * @property {CommandType} type
 * @property {number}   [duration]  — time in ms (move, wait)
 * @property {number}   [x]        — target x (move)
 * @property {number}   [y]        — target y (move)
 * @property {import('../entities/House.js').House} [house] — target house (aim, smash, highlight)
 * @property {import('../entities/House.js').House[]} [houses] — all houses (clearHighlights)
 * @property {Function} [fn]       — arbitrary callback (callback)
 */

/**
 * KrakenPuppeteer — a command-queue system that drives the Kraken
 * programmatically. Scenes push commands; the puppeteer ticks through
 * them one-by-one on each `update(dt)` call.
 *
 * Design principles:
 *  - Pure logic module with no DOM/browser dependency (testable).
 *  - Commands are plain objects — easy to serialise / inspect.
 *  - Each command runs to completion before the next starts.
 *  - Provides lifecycle hooks (onCommandStart, onCommandEnd, onQueueEmpty)
 *    so scenes can react without coupling to internal state.
 */
export class KrakenPuppeteer {
  /**
   * @param {import('../entities/Kraken.js').Kraken} kraken
   */
  constructor(kraken) {
    /** @type {import('../entities/Kraken.js').Kraken} */
    this.kraken = kraken;

    /** @type {PuppeteerCommand[]} */
    this._queue = [];

    /** @type {PuppeteerCommand|null} */
    this._active = null;

    /** @type {number} elapsed ms for the active command */
    this._elapsed = 0;

    // Snapshot of starting position for interpolation (move command)
    /** @type {number} */
    this._startX = 0;
    /** @type {number} */
    this._startY = 0;

    // Lifecycle hooks — set by the scene
    /** @type {((cmd: PuppeteerCommand) => void)|null} */
    this.onCommandStart = null;
    /** @type {((cmd: PuppeteerCommand) => void)|null} */
    this.onCommandEnd = null;
    /** @type {(() => void)|null} */
    this.onQueueEmpty = null;
  }

  // ────────────────────────── Queue API ──────────────────────────

  /**
   * Enqueue a single command.
   * @param {PuppeteerCommand} cmd
   * @returns {KrakenPuppeteer} — chainable
   */
  enqueue(cmd) {
    this._queue.push(cmd);
    return this;
  }

  /**
   * Enqueue multiple commands at once.
   * @param {PuppeteerCommand[]} cmds
   * @returns {KrakenPuppeteer}
   */
  enqueueAll(cmds) {
    this._queue.push(...cmds);
    return this;
  }

  /**
   * Clear the queue and cancel the active command.
   */
  clear() {
    this._queue.length = 0;
    this._active = null;
    this._elapsed = 0;
  }

  /**
   * @returns {boolean} true when there is no active or queued command.
   */
  isIdle() {
    return this._active === null && this._queue.length === 0;
  }

  /**
   * @returns {number} number of commands remaining (active + queued).
   */
  get remaining() {
    return (this._active ? 1 : 0) + this._queue.length;
  }

  /**
   * @returns {PuppeteerCommand|null} the currently-executing command.
   */
  get activeCommand() {
    return this._active;
  }

  // ──────────────────── Convenience Builders ─────────────────────

  /**
   * Queue: move the kraken to (x, y) over `duration` ms.
   * @param {number} x
   * @param {number} y
   * @param {number} [duration=400]
   * @returns {KrakenPuppeteer}
   */
  moveTo(x, y, duration = 400) {
    return this.enqueue({ type: 'move', x, y, duration });
  }

  /**
   * Queue: kraken aims at a house (triggers Kraken.aimAt internally).
   * Completes when the Kraken returns to idle after the full
   * aim → smash → recover cycle.
   * @param {import('../entities/House.js').House} house
   * @returns {KrakenPuppeteer}
   */
  aimAndSmash(house) {
    return this.enqueue({ type: 'aim', house });
  }

  /**
   * Queue: wait for `duration` ms doing nothing.
   * @param {number} duration — ms
   * @returns {KrakenPuppeteer}
   */
  wait(duration) {
    return this.enqueue({ type: 'wait', duration });
  }

  /**
   * Queue: highlight a house.
   * @param {import('../entities/House.js').House} house
   * @returns {KrakenPuppeteer}
   */
  highlight(house) {
    return this.enqueue({ type: 'highlight', house });
  }

  /**
   * Queue: clear highlights on all houses.
   * @param {import('../entities/House.js').House[]} houses
   * @returns {KrakenPuppeteer}
   */
  clearHighlights(houses) {
    return this.enqueue({ type: 'clearHighlights', houses });
  }

  /**
   * Queue: invoke an arbitrary callback. Completes immediately.
   * @param {Function} fn
   * @returns {KrakenPuppeteer}
   */
  call(fn) {
    return this.enqueue({ type: 'callback', fn });
  }

  /**
   * Queue: set kraken back to idle state explicitly.
   * @returns {KrakenPuppeteer}
   */
  idle() {
    return this.enqueue({ type: 'idle' });
  }

  // ──────────────────────── Tick / Update ────────────────────────

  /**
   * Advance the puppeteer. Call once per game tick.
   * @param {number} dt — delta-time in ms
   */
  update(dt) {
    // If no active command, dequeue next
    if (!this._active) {
      if (this._queue.length === 0) return;
      this._active = this._queue.shift();
      this._elapsed = 0;
      this._beginCommand(this._active);
    }

    // Tick the active command
    this._elapsed += dt;
    const done = this._tickCommand(this._active, dt);

    if (done) {
      const finished = this._active;
      this._active = null;
      this._elapsed = 0;
      if (this.onCommandEnd) this.onCommandEnd(finished);

      // If the queue is now empty, fire onQueueEmpty
      if (this._queue.length === 0) {
        if (this.onQueueEmpty) this.onQueueEmpty();
      }
    }
  }

  // ───────────────── Command Lifecycle (private) ─────────────────

  /**
   * Called once when a command starts executing.
   * @param {PuppeteerCommand} cmd
   */
  _beginCommand(cmd) {
    if (this.onCommandStart) this.onCommandStart(cmd);

    switch (cmd.type) {
      case 'move':
        this._startX = this.kraken.x;
        this._startY = this.kraken.y;
        break;

      case 'aim':
        // Kick off the Kraken's internal state machine
        this.kraken.aimAt(cmd.house);
        break;

      case 'highlight':
        if (cmd.house) cmd.house.setHighlighted(true);
        break;

      case 'clearHighlights':
        if (cmd.houses) {
          for (const h of cmd.houses) h.setHighlighted(false);
        }
        break;

      case 'callback':
        if (cmd.fn) cmd.fn();
        break;

      case 'idle':
        this.kraken.state = 'idle';
        this.kraken.timer = 0;
        this.kraken.targetHouse = null;
        break;

      case 'wait':
        // Nothing to initialise
        break;
    }
  }

  /**
   * Tick an active command. Returns true when the command is done.
   * @param {PuppeteerCommand} cmd
   * @param {number} dt
   * @returns {boolean}
   */
  _tickCommand(cmd, dt) {
    switch (cmd.type) {
      case 'move': {
        const t = Math.min(1, this._elapsed / (cmd.duration || 400));
        this.kraken.x = lerp(this._startX, cmd.x, t);
        this.kraken.y = lerp(this._startY, cmd.y, t);
        return t >= 1;
      }

      case 'aim':
        // Delegate to kraken's own update; done when kraken returns to idle
        this.kraken.update(dt);
        return this.kraken.isIdle();

      case 'wait':
        return this._elapsed >= (cmd.duration || 0);

      case 'highlight':
      case 'clearHighlights':
      case 'callback':
      case 'idle':
        // Instant commands — already executed in _beginCommand
        return true;

      default:
        // Unknown command type — skip immediately
        return true;
    }
  }
}
