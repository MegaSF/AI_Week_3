import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  SCENES,
  MAX_MISTAKES,
} from '../utils/constants.js';
import { calculateScore } from '../logic/scoring.js';
import { House, layoutHouses } from '../entities/House.js';
import { Kraken } from '../entities/Kraken.js';
import { KrakenPuppeteer } from '../systems/KrakenPuppeteer.js';
import { Effect } from '../entities/Effect.js';

/**
 * AttemptScene — player taps houses in remembered order.
 *
 * The Kraken's smash animation is driven entirely by the KrakenPuppeteer.
 * When the player taps a house the scene enqueues an aim-and-smash command
 * followed by a callback that evaluates correct / wrong. Input is blocked
 * while the puppeteer is busy.
 */
export class AttemptScene {
  constructor(game) {
    this.game = game;
    this._data = null;
    this._houseEntities = [];
    this._kraken = null;
    this._puppeteer = null;
    this._effects = [];
    this._currentIndex = 0;
    this._mistakes = 0;
    this._streak = 0;
    this._score = 0;
    this._feedbackText = '';
    this._feedbackTimer = 0;
    this._feedbackColour = '#ffffff';
    this._inputCleanup = null;
    this._distractorPhase = 0;
  }

  enter(data) {
    this._data = data;
    this._currentIndex = 0;
    this._mistakes = 0;
    this._streak = data.streak || 0;
    this._score = data.score || 0;
    this._feedbackText = '';
    this._feedbackTimer = 0;

    // Layout houses
    const layout = layoutHouses(data.houseCount, CANVAS_WIDTH, CANVAS_HEIGHT);
    this._houseEntities = layout.map(
      (h) => new House(h.id, h.x, h.y, h.w, h.h)
    );

    // Create Kraken (centred in bottom zone)
    this._kraken = new Kraken(
      CANVAS_WIDTH / 2 - 48,
      CANVAS_HEIGHT * 0.82 - 48
    );

    // Create Puppeteer — drives the kraken programmatically
    this._puppeteer = new KrakenPuppeteer(this._kraken);

    this._effects = [];
    this._distractorPhase = 0;

    this._inputCleanup = this.game.input.onInput((event) => this.onInput(event));
  }

  exit() {
    if (this._inputCleanup) {
      this._inputCleanup();
      this._inputCleanup = null;
    }
    if (this._puppeteer) this._puppeteer.clear();
  }

  update(dt) {
    // Tick the puppeteer (drives kraken state machine)
    this._puppeteer.update(dt);

    this._distractorPhase += dt * 0.003;

    for (const h of this._houseEntities) {
      h.update(dt);
    }

    // Update effects
    this._effects = this._effects.filter((e) => {
      e.update(dt);
      return !e.isDone();
    });

    // Feedback text timer
    if (this._feedbackTimer > 0) {
      this._feedbackTimer -= dt;
      if (this._feedbackTimer <= 0) {
        this._feedbackText = '';
      }
    }
  }

  render(ctx) {
    const cx = CANVAS_WIDTH / 2;
    const time = performance.now() * 0.001;

    // Ocean background
    this.game.renderer.drawOceanBackground(time, { shoreLine: 0.48 });

    // Draw houses (with distractor effects for level 4+)
    for (const h of this._houseEntities) {
      if (this._data.distractors && !h.highlighted) {
        ctx.save();
        // Wobble distractor
        const wobble = Math.sin(this._distractorPhase + h.id * 1.5) * 3;
        ctx.translate(wobble, 0);
        h.render(ctx, this.game.assets);
        ctx.restore();
      } else {
        h.render(ctx, this.game.assets);
      }
    }

    // Draw Kraken
    this._kraken.render(ctx, this.game.assets);

    // Draw effects
    for (const e of this._effects) {
      e.render(ctx);
    }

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

    // Instruction text
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#88ccff';
    ctx.textAlign = 'center';
    ctx.fillText('Tap in order!', cx, 24);

    // Score
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ffdd00';
    ctx.textAlign = 'right';
    ctx.fillText(`${this._score} pts`, CANVAS_WIDTH - 18, 24);

    // Hearts panel (below HUD)
    const heartsLeft = MAX_MISTAKES - this._mistakes;
    const heartPanelW = (MAX_MISTAKES * 20) + 16;
    this.game.renderer.drawPanel(8, 46, heartPanelW, 22, {
      fillColor: 'rgba(5, 13, 26, 0.6)',
      borderColor: '#2a1a1a',
    });
    ctx.font = '14px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < MAX_MISTAKES; i++) {
      const hx = 16 + i * 20;
      if (i < heartsLeft) {
        ctx.fillStyle = '#ff4466';
        ctx.shadowColor = '#ff4466';
        ctx.shadowBlur = 4;
        ctx.fillText('♥', hx, 57);
      } else {
        ctx.fillStyle = '#332222';
        ctx.shadowBlur = 0;
        ctx.fillText('♡', hx, 57);
      }
    }
    ctx.shadowBlur = 0;

    // Sequence progress bar (bottom)
    const dotTotal = this._data.sequence.length;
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
      const isCompleted = i < this._currentIndex;
      const dotX = barX + 12 + i * (dotSize + dotGap);
      const dotY = barY + 13;

      if (isCompleted) {
        ctx.fillStyle = '#00ff88';
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = 6;
      } else {
        ctx.fillStyle = '#1a2a3a';
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.arc(dotX + dotSize / 2, dotY, dotSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Feedback text with glow
    if (this._feedbackText) {
      const feedAlpha = Math.min(1, this._feedbackTimer / 400);
      ctx.save();
      ctx.globalAlpha = feedAlpha;
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Shadow
      ctx.fillStyle = '#000000';
      ctx.fillText(this._feedbackText, cx + 1, CANVAS_HEIGHT * 0.65 + 1);
      // Glow
      ctx.shadowColor = this._feedbackColour;
      ctx.shadowBlur = 12;
      ctx.fillStyle = this._feedbackColour;
      ctx.fillText(this._feedbackText, cx, CANVAS_HEIGHT * 0.65);
      ctx.restore();
    }
  }

  onInput(event) {
    // Handle 'm' key mute toggle
    if (event.type === 'mute') {
      this.game.audio.toggleMute();
      return;
    }

    if (event.type !== 'down') return;

    // Block input while the puppeteer is running a smash sequence
    if (!this._puppeteer.isIdle()) return;

    // Check mute toggle (top-right region)
    if (event.x > CANVAS_WIDTH - 60 && event.y < 50) {
      this.game.audio.toggleMute();
      return;
    }

    // Find clicked house
    const house = this._houseEntities.find((h) =>
      h.containsPoint(event.x, event.y)
    );
    if (!house) return;

    // Build a puppeteer command sequence for this tap:
    //   1. Play slam sound
    //   2. Aim and smash (full kraken animation cycle)
    //   3. Evaluate correct/wrong via callback
    const p = this._puppeteer;

    p.call(() => {
      this.game.audio.playSlam();
    });

    p.aimAndSmash(house);

    p.call(() => {
      const expectedId = this._data.sequence[this._currentIndex];
      const isCorrect = house.id === expectedId;

      if (isCorrect) {
        this._handleCorrect(house);
      } else {
        this._handleWrong(house, expectedId);
      }
    });
  }

  _handleCorrect(house) {
    // Layered sounds: crack shortly after slam, then chime
    this.game.audio.playCrack();
    setTimeout(() => this.game.audio.playChime(), 100);

    // Visual feedback
    house.crack();
    house.flash('#00ff88', 400);
    this.game.renderer.shake(6);
    this._effects.push(
      Effect.smash(house.x + house.width / 2, house.y + house.height / 2)
    );
    this._effects.push(
      Effect.success(house.x + house.width / 2, house.y)
    );

    // Teaching feedback
    this._feedbackText = 'The Kraken remembered!';
    this._feedbackColour = '#00ff88';
    this._feedbackTimer = 1000;

    // Update score
    this._streak++;
    this._currentIndex++;
    const roundPoints = calculateScore(this._data.level, 0, this._streak);
    this._score += roundPoints;

    // Check if round complete
    if (this._currentIndex >= this._data.sequence.length) {
      // Queue a short pause then transition via puppeteer
      this._puppeteer.wait(500);
      this._puppeteer.call(() => {
        this.game.sceneManager.replace(SCENES.RESULT, {
          ...this._data,
          success: true,
          score: this._score,
          streak: this._streak,
          mistakes: this._mistakes,
        });
      });
    }
  }

  _handleWrong(house, expectedId) {
    // Layered sounds: buzzer at t+200ms
    setTimeout(() => this.game.audio.playBuzzer(), 200);

    // Flash the wrong house red
    house.flash('#ff4444', 400);

    // Highlight the correct house via puppeteer
    const correctHouse = this._houseEntities.find((h) => h.id === expectedId);
    if (correctHouse) {
      correctHouse.flash('#00ff88', 600);
      this._puppeteer.highlight(correctHouse);
      this._puppeteer.wait(1000);
      this._puppeteer.clearHighlights(this._houseEntities);
    }

    // Teaching feedback
    this._feedbackText = 'Oops! The Kraken got confused.';
    this._feedbackColour = '#ff4444';
    this._feedbackTimer = 1500;

    this._mistakes++;
    this._streak = 0;

    if (this._mistakes >= MAX_MISTAKES) {
      // Queue a pause then transition to result via puppeteer
      this._puppeteer.wait(1300);
      this._puppeteer.call(() => {
        this.game.sceneManager.replace(SCENES.RESULT, {
          ...this._data,
          success: false,
          score: this._score,
          streak: 0,
          mistakes: this._mistakes,
        });
      });
    }
  }
}
