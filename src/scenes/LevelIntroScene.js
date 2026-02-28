import { CANVAS_WIDTH, SCENES } from '../utils/constants.js';
import { getDifficultyConfig } from '../logic/difficulty.js';

/**
 * LevelIntroScene — Shows level number and difficulty info before the round.
 * Auto-advances after 2000ms or on click/tap.
 */
export class LevelIntroScene {
  constructor(game) {
    this.game = game;
    this._data = null;
    this._config = null;
    this._timer = 0;
    this._autoAdvanceMs = 2000;
    this._inputCleanup = null;
    this._fadeIn = 0;
  }

  enter(data) {
    this._data = data;
    this._config = getDifficultyConfig(data.level);
    this._timer = 0;
    this._fadeIn = 0;

    this._inputCleanup = this.game.input.onInput((event) => {
      this.onInput(event);
    });
  }

  exit() {
    if (this._inputCleanup) {
      this._inputCleanup();
      this._inputCleanup = null;
    }
  }

  onInput(event) {
    if (event.type === 'down') {
      this._advance();
    }
  }

  _advance() {
    this.game.sceneManager.replace(SCENES.SHOW, { ...this._data });
  }

  update(dt) {
    this._timer += dt;
    this._fadeIn = Math.min(1, this._timer / 300);

    if (this._timer >= this._autoAdvanceMs) {
      this._advance();
    }
  }

  render(ctx) {
    const time = performance.now() * 0.001;
    const cx = CANVAS_WIDTH / 2;

    // Ocean background with stars
    this.game.renderer.drawOceanBackground(time, { shoreLine: 0.55, stars: true });

    ctx.globalAlpha = this._fadeIn;

    // Main card panel
    const cardW = 320;
    const cardH = 240;
    const cardX = cx - cardW / 2;
    const cardY = 140;

    this.game.renderer.drawPanel(cardX, cardY, cardW, cardH, {
      fillColor: 'rgba(8, 18, 38, 0.88)',
      borderColor: '#ffd700',
      title: `LEVEL ${this._data.level}`,
    });

    // Difficulty info
    ctx.fillStyle = '#88ccff';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${this._config.houseCount} houses`,
      cx,
      cardY + 80
    );
    ctx.fillText(
      `${this._config.sequenceLength} to remember`,
      cx,
      cardY + 105
    );

    // Teaching text
    ctx.fillStyle = '#ccddee';
    ctx.font = '13px monospace';
    const seqLen = this._config.sequenceLength;
    ctx.fillText(
      `Show the Kraken ${seqLen} house${seqLen > 1 ? 's' : ''}!`,
      cx,
      cardY + 145
    );

    // Score display
    if (this._data.score > 0) {
      ctx.fillStyle = '#44cc44';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`Score: ${this._data.score}`, cx, cardY + 185);
    }

    // Decorative wave-line separator
    ctx.strokeStyle = 'rgba(100, 180, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = cardX + 20; x < cardX + cardW - 20; x += 2) {
      const sy = cardY + 60 + Math.sin(x * 0.05 + time * 2) * 2;
      x === cardX + 20 ? ctx.moveTo(x, sy) : ctx.lineTo(x, sy);
    }
    ctx.stroke();

    // Prompt (pulsing)
    const pulse = 0.4 + 0.6 * Math.sin(this._timer * 0.004);
    ctx.fillStyle = `rgba(136, 204, 255, ${pulse})`;
    ctx.font = '12px monospace';
    ctx.fillText('Tap to begin or wait...', cx, cardY + cardH + 40);

    ctx.globalAlpha = 1;
  }
}
