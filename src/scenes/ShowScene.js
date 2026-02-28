import { CANVAS_WIDTH, CANVAS_HEIGHT, SCENES } from '../utils/constants.js';
import { getDifficultyConfig } from '../logic/difficulty.js';
import { generateSequence } from '../logic/sequence.js';
import { House, layoutHouses } from '../entities/House.js';
import { Kraken } from '../entities/Kraken.js';
import { KrakenPuppeteer } from '../systems/KrakenPuppeteer.js';

/**
 * ShowScene — highlights houses in sequence for the player to memorise.
 *
 * The entire show phase is driven by the KrakenPuppeteer command queue:
 *   1. Pre-show pause   (wait 500ms)
 *   2. For each target:  highlight → pip sound → wait showTimeMs → clear → gap 300ms
 *   3. Post-show pause  (wait 400ms)
 *   4. → transition to AttemptScene (via onQueueEmpty)
 */
export class ShowScene {
  constructor(game) {
    this.game = game;
    this._data = null;
    this._config = null;
    this._houseEntities = [];
    this._kraken = null;
    this._puppeteer = null;
    this._sequence = [];
    this._seqIndex = 0;
    this._highlightingIndex = -1;
    this._done = false;
  }

  enter(data) {
    this._data = data;
    this._config = getDifficultyConfig(data.level);
    this._done = false;
    this._seqIndex = 0;
    this._highlightingIndex = -1;

    // Generate sequence
    this._sequence = generateSequence(
      this._config.sequenceLength,
      this._config.houseCount
    );

    // Layout houses
    const layout = layoutHouses(
      this._config.houseCount,
      CANVAS_WIDTH,
      CANVAS_HEIGHT
    );
    this._houseEntities = layout.map(
      (h) => new House(h.id, h.x, h.y, h.w, h.h)
    );

    // Create Kraken in bottom zone (centred, bottom 20%)
    this._kraken = new Kraken(
      CANVAS_WIDTH / 2 - 48,
      CANVAS_HEIGHT * 0.82 - 48
    );

    // Build the puppeteered command queue
    this._puppeteer = new KrakenPuppeteer(this._kraken);
    this._buildShowQueue();

    // Start gameplay music (boss track for level 5+)
    if (this.game.music) {
      const trackName = this._data.level >= 5 ? 'boss' : 'gameplay';
      this.game.music.play(trackName);
    }

    // When the queue drains, transition to the attempt scene
    this._puppeteer.onQueueEmpty = () => {
      if (!this._done) {
        this._done = true;
        this._transitionToAttempt();
      }
    };
  }

  exit() {
    // Clear highlights and stop the puppeteer
    for (const h of this._houseEntities) {
      h.setHighlighted(false);
    }
    if (this._puppeteer) this._puppeteer.clear();
  }

  update(dt) {
    if (this._done) return;
    this._puppeteer.update(dt);
  }

  render(ctx) {
    const cx = CANVAS_WIDTH / 2;
    const time = performance.now() * 0.001;

    // Ocean background
    this.game.renderer.drawOceanBackground(time, { shoreLine: 0.48 });

    // Draw houses
    for (const h of this._houseEntities) {
      h.render(ctx, this.game.assets);
    }

    // Draw Kraken
    this._kraken.render(ctx, this.game.assets);

    // Top HUD panel
    this.game.renderer.drawPanel(8, 6, CANVAS_WIDTH - 16, 36, {
      fillColor: 'rgba(5, 13, 26, 0.75)',
      borderColor: '#1a3a5c',
    });

    // Level label
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ffd700';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`LVL ${this._data.level}`, 18, 24);

    // Teaching text
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#88ccff';
    ctx.textAlign = 'center';
    ctx.fillText('Watch carefully!', cx, 24);

    // Score
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ffdd00';
    ctx.textAlign = 'right';
    ctx.fillText(`${this._data.score} pts`, CANVAS_WIDTH - 18, 24);

    // Sequence progress bar (bottom)
    const dotTotal = this._sequence.length;
    const dotSize = 8;
    const dotGap = 6;
    const barW = dotTotal * (dotSize + dotGap) - dotGap + 24;
    const barX = cx - barW / 2;
    const barY = CANVAS_HEIGHT - 38;

    this.game.renderer.drawPanel(barX, barY, barW, 26, {
      fillColor: 'rgba(5, 13, 26, 0.75)',
      borderColor: '#1a3a5c',
    });

    for (let i = 0; i < dotTotal; i++) {
      const isCompleted = i < this._seqIndex;
      const isActive = i === this._highlightingIndex;
      const dotX = barX + 12 + i * (dotSize + dotGap);
      const dotY = barY + 13;

      if (isCompleted) {
        ctx.fillStyle = '#00ff88';
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = 6;
      } else if (isActive) {
        const pulse = 0.7 + 0.3 * Math.sin(time * 8);
        ctx.fillStyle = `rgba(255, 221, 0, ${pulse})`;
        ctx.shadowColor = '#ffdd00';
        ctx.shadowBlur = 8;
      } else {
        ctx.fillStyle = '#1a2a3a';
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.arc(dotX + dotSize / 2, dotY, dotSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  onInput() {
    // No input during show phase
  }

  /**
   * Build the full show-phase command queue using the puppeteer.
   *
   * The queue is fully deterministic and driven by code — no ad-hoc
   * timer/phase state machine needed.
   */
  _buildShowQueue() {
    const p = this._puppeteer;

    // Pre-show pause
    p.wait(500);

    for (let i = 0; i < this._sequence.length; i++) {
      const houseId = this._sequence[i];
      const house = this._houseEntities.find((h) => h.id === houseId);

      // Track which index is currently highlighting (for the progress dots)
      p.call(() => {
        this._highlightingIndex = i;
      });

      // Highlight the target house + play pip
      p.highlight(house);
      p.call(() => {
        this.game.audio.playPip();
      });

      // Hold highlight for showTimeMs
      p.wait(this._config.showTimeMs);

      // Clear all highlights
      p.clearHighlights(this._houseEntities);

      // Advance the completed-dot counter
      p.call(() => {
        this._seqIndex = i + 1;
        this._highlightingIndex = -1;
      });

      // Inter-target gap (skip after the last target)
      if (i < this._sequence.length - 1) {
        p.wait(300);
      }
    }

    // Post-show pause
    p.wait(400);
  }

  _transitionToAttempt() {
    this.game.sceneManager.replace(SCENES.ATTEMPT, {
      ...this._data,
      sequence: this._sequence,
      sequenceLength: this._config.sequenceLength,
      houseCount: this._config.houseCount,
      distractors: this._config.distractors,
      currentIndex: 0,
      mistakes: 0,
    });
  }
}
