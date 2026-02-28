import { parseStory, getPaceMultiplier } from './storyParser.js';
import { getStoryMarkdown, hasStory } from './storyRegistry.js';
import { clamp } from '../utils/helpers.js';

/**
 * CinematicEngine — drives cinematic story sequences.
 *
 * This is the core state machine that:
 * 1. Loads a story by trigger ID from the registry
 * 2. Parses it into beats
 * 3. Advances through beats with typewriter text, timing, and transitions
 * 4. Exposes state for the CinematicRenderer to draw
 *
 * Implements the Scene interface (enter, exit, update, render) so it can be
 * used directly with SceneManager, but the actual rendering is delegated
 * to CinematicRenderer.
 */

/** Typewriter speed: characters per second by pace */
const TYPEWRITER_CPS = {
  slow: 25,
  medium: 40,
  fast: 60,
};

/** Fade duration in ms */
const FADE_DURATION = 500;

/**
 * @typedef {'idle'|'fade-in'|'typing'|'waiting'|'fade-out'|'beat-transition'|'done'} EngineState
 */

export class CinematicEngine {
  constructor() {
    /** @type {import('./storyParser.js').ParsedStory|null} */
    this._story = null;

    /** @type {EngineState} */
    this._state = 'idle';

    /** Current beat index */
    this._beatIndex = 0;

    /** Timer for current phase (ms) */
    this._timer = 0;

    /** Number of typewriter characters revealed */
    this._typewriterChars = 0;

    /** Fade alpha (0 = black, 1 = fully visible) */
    this._fadeAlpha = 0;

    /** Pace multiplier */
    this._paceMultiplier = 1.0;

    /** Characters per second for typewriter */
    this._cps = TYPEWRITER_CPS.medium;

    /** Callback when cinematic ends */
    this._onComplete = null;

    /** Whether user requested advance */
    this._advanceRequested = false;

    /** Whether user is holding to skip */
    this._skipHeld = false;

    /** Reference to game (set by SceneManager.register) */
    this.game = null;
  }

  /**
   * Check if a cinematic is available for a trigger.
   * @param {string} trigger
   * @returns {boolean}
   */
  isAvailable(trigger) {
    return hasStory(trigger);
  }

  /**
   * Start a cinematic sequence by trigger ID.
   * @param {string} trigger - e.g. 'before-level-1'
   * @param {Function} [onComplete] - Called when cinematic ends
   * @returns {boolean} true if cinematic was found and started
   */
  start(trigger, onComplete) {
    const markdown = getStoryMarkdown(trigger);
    if (!markdown) return false;

    this._story = parseStory(markdown);
    this._onComplete = onComplete || null;
    this._beatIndex = 0;
    this._timer = 0;
    this._typewriterChars = 0;
    this._fadeAlpha = 0;
    this._advanceRequested = false;
    this._skipHeld = false;

    const pace = this._story.meta.pace || 'medium';
    this._paceMultiplier = getPaceMultiplier(pace);
    this._cps = TYPEWRITER_CPS[pace] || TYPEWRITER_CPS.medium;

    this._state = 'fade-in';
    return true;
  }

  /**
   * Scene interface — enter. Called by SceneManager.
   * @param {Object} data - { trigger: string, onComplete: Function }
   */
  enter(data) {
    if (data && data.trigger) {
      this.start(data.trigger, data.onComplete);
    }
  }

  /**
   * Scene interface — exit. Cleanup.
   */
  exit() {
    this._story = null;
    this._state = 'idle';
  }

  /**
   * Handle tap/click — advance to next beat or finish typing.
   */
  handleTap() {
    this._advanceRequested = true;
  }

  /**
   * Handle hold start — begin skipping.
   */
  handleHoldStart() {
    this._skipHeld = true;
  }

  /**
   * Handle hold end — stop skipping.
   */
  handleHoldEnd() {
    this._skipHeld = false;
  }

  /**
   * Scene interface — update. Drives the state machine.
   * @param {number} dt - Delta time in ms
   */
  update(dt) {
    if (!this._story || this._state === 'idle' || this._state === 'done') return;

    const beat = this._story.beats[this._beatIndex];
    if (!beat) {
      this._finish();
      return;
    }

    // Skip-hold: fast forward through everything
    if (this._skipHeld) {
      dt *= 5;
    }

    switch (this._state) {
      case 'fade-in':
        this._timer += dt;
        this._fadeAlpha = clamp(this._timer / FADE_DURATION, 0, 1);
        if (this._timer >= FADE_DURATION) {
          this._state = 'typing';
          this._timer = 0;
          this._typewriterChars = 0;
        }
        break;

      case 'typing': {
        this._timer += dt;
        this._typewriterChars = Math.floor((this._timer / 1000) * this._cps);

        if (this._advanceRequested) {
          // Tap during typing: reveal all text immediately
          this._typewriterChars = beat.text.length;
          this._state = 'waiting';
          this._timer = 0;
          this._advanceRequested = false;
          break;
        }

        if (this._typewriterChars >= beat.text.length) {
          this._typewriterChars = beat.text.length;
          this._state = 'waiting';
          this._timer = 0;
        }
        break;
      }

      case 'waiting':
        this._timer += dt;
        if (
          this._advanceRequested ||
          this._timer >= beat.duration * this._paceMultiplier
        ) {
          this._advanceRequested = false;
          this._advanceBeat();
        }
        break;

      case 'beat-transition':
        this._timer += dt;
        this._fadeAlpha = clamp(1 - this._timer / 300, 0, 1);
        if (this._timer >= 300) {
          this._timer = 0;
          this._typewriterChars = 0;
          this._fadeAlpha = 0;
          this._state = 'fade-in';
        }
        break;

      case 'fade-out':
        this._timer += dt;
        this._fadeAlpha = clamp(1 - this._timer / FADE_DURATION, 0, 1);
        if (this._timer >= FADE_DURATION) {
          this._finish();
        }
        break;
    }
  }

  /**
   * Advance to the next beat, or start fade-out if done.
   */
  _advanceBeat() {
    this._beatIndex++;
    if (this._beatIndex >= this._story.beats.length) {
      this._state = 'fade-out';
      this._timer = 0;
    } else {
      this._state = 'beat-transition';
      this._timer = 0;
    }
  }

  /**
   * Finish the cinematic and call completion callback.
   */
  _finish() {
    this._state = 'done';
    if (this._onComplete) {
      this._onComplete();
    }
  }

  /**
   * Get the current rendering state for CinematicRenderer.
   * @returns {Object|null}
   */
  getRenderState() {
    if (!this._story || this._state === 'idle' || this._state === 'done') {
      return null;
    }

    const beat = this._story.beats[this._beatIndex];
    if (!beat) return null;

    return {
      beat,
      meta: this._story.meta,
      beatProgress: this._getBeatProgress(beat),
      typewriterChars: Math.min(this._typewriterChars, beat.text.length),
      fadeAlpha: this._fadeAlpha,
      beatIndex: this._beatIndex,
      totalBeats: this._story.beats.length,
    };
  }

  /**
   * Calculate beat progress (0..1).
   */
  _getBeatProgress(beat) {
    if (this._state === 'typing') {
      return clamp(this._typewriterChars / beat.text.length, 0, 1) * 0.5;
    }
    if (this._state === 'waiting') {
      const waitDuration = beat.duration * this._paceMultiplier;
      return 0.5 + clamp(this._timer / waitDuration, 0, 1) * 0.5;
    }
    return 0;
  }

  /**
   * Whether the engine is currently playing.
   * @returns {boolean}
   */
  get isPlaying() {
    return this._state !== 'idle' && this._state !== 'done';
  }

  /**
   * Current state (for testing/debugging).
   * @returns {EngineState}
   */
  get state() {
    return this._state;
  }

  /**
   * Current beat index (for testing).
   * @returns {number}
   */
  get beatIndex() {
    return this._beatIndex;
  }
}
