import { CANVAS_WIDTH, CANVAS_HEIGHT, SCENES, LS_KEYS } from '../utils/constants.js';
import { load } from '../utils/helpers.js';
import { Kraken } from '../entities/Kraken.js';

/**
 * GameOverScene — final score screen with sleeping Kraken.
 */
export class GameOverScene {
  constructor(game) {
    this.game = game;
    this._data = null;
    this._bestScore = 0;
    this._inputCleanup = null;
    this._timer = 0;
    this._kraken = null;
  }

  enter(data) {
    this._data = data || { score: 0, level: 1 };
    this._bestScore = load(LS_KEYS.bestScore, 0);
    this._timer = 0;

    // Create a "recovering" (tired) Kraken for display
    this._kraken = new Kraken(
      CANVAS_WIDTH / 2 - 48,
      CANVAS_HEIGHT * 0.2
    );

    this._inputCleanup = this.game.input.onInput((event) => this.onInput(event));

    // Play game over music
    if (this.game.music) this.game.music.play('gameOver');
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
    this.game.renderer.drawOceanBackground(time, { shoreLine: 0.5, stars: true });

    // Draw sleeping Kraken (bob gently)
    ctx.save();
    const bob = Math.sin(time * 1.2) * 4;
    ctx.translate(0, bob);
    this._kraken.render(ctx, this.game.assets);
    // "Zzz" sleep bubbles near the Kraken
    const zAlpha = 0.4 + 0.4 * Math.sin(time * 2);
    ctx.globalAlpha = zAlpha;
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#88ccff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const zx = CANVAS_WIDTH / 2 + 40;
    const zy = CANVAS_HEIGHT * 0.2 - 10;
    ctx.fillText('z', zx, zy + Math.sin(time * 1.5) * 5);
    ctx.font = 'bold 14px monospace';
    ctx.fillText('z', zx + 18, zy - 14 + Math.sin(time * 1.8 + 1) * 4);
    ctx.font = 'bold 10px monospace';
    ctx.fillText('z', zx + 30, zy - 26 + Math.sin(time * 2.1 + 2) * 3);
    ctx.restore();

    // Title with glow
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000000';
    ctx.fillText('GAME OVER', cx + 2, cy - 70 + 2);
    ctx.shadowColor = '#ff6644';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff6644';
    ctx.fillText('GAME OVER', cx, cy - 70);
    ctx.shadowBlur = 0;

    // Score card
    const cardW = 300;
    const cardH = 160;
    const cardX = cx - cardW / 2;
    const cardY = cy - 30;

    this.game.renderer.drawPanel(cardX, cardY, cardW, cardH, {
      fillColor: 'rgba(8, 18, 38, 0.88)',
      borderColor: '#ffdd00',
    });

    // "The Kraken is tired."
    ctx.font = '14px monospace';
    ctx.fillStyle = '#88ccff';
    ctx.textAlign = 'center';
    ctx.fillText('The Kraken is tired.', cx, cardY + 28);

    // Score
    ctx.font = 'bold 24px monospace';
    ctx.shadowColor = '#ffdd00';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffdd00';
    ctx.fillText(`${this._data.score} pts`, cx, cardY + 65);
    ctx.shadowBlur = 0;

    // Best score
    ctx.font = '14px monospace';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText(`Best: ${this._bestScore}`, cx, cardY + 100);

    // Reached level
    ctx.font = '12px monospace';
    ctx.fillStyle = '#667788';
    ctx.fillText(`Reached Level ${this._data.level}`, cx, cardY + 125);

    // Restart hint (pulsing)
    const pulse = 0.4 + 0.6 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(136, 204, 255, ${pulse})`;
    ctx.font = '12px monospace';
    ctx.fillText('Tap to return to menu...', cx, CANVAS_HEIGHT - 50);
  }

  onInput(event) {
    if (event.type !== 'down') return;
    if (this._timer < 500) return;

    this.game.audio.playClick();
    this.game.sceneManager.replace(SCENES.MENU);
  }
}
