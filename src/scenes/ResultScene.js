import { CANVAS_WIDTH, CANVAS_HEIGHT, SCENES, LS_KEYS } from '../utils/constants.js';
import { save, load } from '../utils/helpers.js';
import { isNewBestScore } from '../logic/scoring.js';

/**
 * ResultScene — shows round result (success or failure).
 */
export class ResultScene {
  constructor(game) {
    this.game = game;
    this._data = null;
    this._newBest = false;
    this._inputCleanup = null;
    this._timer = 0;
  }

  enter(data) {
    this._data = data;
    this._timer = 0;

    // Check and save best score
    const bestScore = load(LS_KEYS.bestScore, 0);
    this._newBest = isNewBestScore(data.score, bestScore);
    if (this._newBest) {
      save(LS_KEYS.bestScore, data.score);
    }

    // Save highest level
    const highestLevel = load(LS_KEYS.highestLevel, 0);
    if (data.level > highestLevel) {
      save(LS_KEYS.highestLevel, data.level);
    }

    // Play appropriate sound and music
    if (data.success) {
      this.game.audio.playFanfare();
      if (this.game.music) this.game.music.play('levelComplete');
    } else {
      if (this.game.music) this.game.music.stop();
    }

    this._inputCleanup = this.game.input.onInput((event) => this.onInput(event));
  }

  exit() {
    if (this._inputCleanup) {
      this._inputCleanup();
      this._inputCleanup = null;
    }
  }

  update(dt) {
    this._timer += dt;
  }

  render(ctx) {
    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;
    const time = performance.now() * 0.001;

    // Ocean background with stars
    this.game.renderer.drawOceanBackground(time, { shoreLine: 0.6, stars: true });

    // Result card
    const cardW = 340;
    const cardH = 280;
    const cardX = cx - cardW / 2;
    const cardY = cy - cardH / 2 - 20;

    if (this._data.success) {
      // === SUCCESS ===
      this.game.renderer.drawPanel(cardX, cardY, cardW, cardH, {
        fillColor: 'rgba(0, 40, 20, 0.88)',
        borderColor: '#00ff88',
        title: 'LEVEL COMPLETE!',
      });

      // Sub-heading
      ctx.font = '14px monospace';
      ctx.fillStyle = '#88ccff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('The Kraken learned well!', cx, cardY + 70);
      ctx.fillText(`Level ${this._data.level} complete.`, cx, cardY + 92);

      // Score with glow
      ctx.font = 'bold 24px monospace';
      ctx.shadowColor = '#ffdd00';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffdd00';
      ctx.fillText(`${this._data.score} pts`, cx, cardY + 140);
      ctx.shadowBlur = 0;

      // New best badge
      if (this._newBest) {
        const badgePulse = 0.8 + 0.2 * Math.sin(time * 5);
        ctx.save();
        ctx.globalAlpha = badgePulse;
        ctx.font = 'bold 16px monospace';
        ctx.fillStyle = '#ff66ff';
        ctx.shadowColor = '#ff66ff';
        ctx.shadowBlur = 8;
        ctx.fillText('★ NEW BEST SCORE! ★', cx, cardY + 180);
        ctx.restore();
      }

      // Continue hint
      const hintAlpha = 0.4 + 0.6 * Math.sin(time * 3);
      ctx.fillStyle = `rgba(136, 204, 255, ${hintAlpha})`;
      ctx.font = '12px monospace';
      ctx.fillText('Tap to continue...', cx, cardY + cardH + 30);
    } else {
      // === FAILURE ===
      this.game.renderer.drawPanel(cardX, cardY, cardW, cardH, {
        fillColor: 'rgba(40, 10, 10, 0.88)',
        borderColor: '#ff4444',
        title: 'ROUND FAILED',
      });

      // Sub-heading
      ctx.font = '14px monospace';
      ctx.fillStyle = '#88ccff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('The Kraken is confused.', cx, cardY + 70);
      ctx.fillText('Time to rest...', cx, cardY + 92);

      // Score
      ctx.font = 'bold 24px monospace';
      ctx.fillStyle = '#ffdd00';
      ctx.fillText(`${this._data.score} pts`, cx, cardY + 140);

      // Retry hint
      const hintAlpha = 0.4 + 0.6 * Math.sin(time * 3);
      ctx.fillStyle = `rgba(255, 136, 136, ${hintAlpha})`;
      ctx.font = '12px monospace';
      ctx.fillText('Tap to continue...', cx, cardY + cardH + 30);
    }
  }

  onInput(event) {
    if (event.type !== 'down') return;
    // Debounce — require 500ms before allowing advance
    if (this._timer < 500) return;

    this.game.audio.playClick();

    if (this._data.success) {
      // Advance to next level
      this.game.sceneManager.replace(SCENES.LEVEL_INTRO, {
        level: this._data.level + 1,
        score: this._data.score,
        streak: this._data.streak,
        bestScore: load(LS_KEYS.bestScore, 0),
      });
    } else {
      // Game over — too many mistakes
      this.game.sceneManager.replace(SCENES.GAME_OVER, {
        score: this._data.score,
        level: this._data.level,
        bestScore: load(LS_KEYS.bestScore, 0),
      });
    }
  }
}
