import { CANVAS_WIDTH, CANVAS_HEIGHT, SCENES, LS_KEYS } from '../utils/constants.js';
import { load } from '../utils/helpers.js';
import { Kraken } from '../entities/Kraken.js';

/**
 * MenuScene — Title screen with best score and start button.
 */
export class MenuScene {
  constructor(game) {
    this.game = game;
    this._bestScore = 0;
    this._pulsePhase = 0;
    this._inputCleanup = null;
    this._kraken = null;
    this._bubbles = [];
  }

  enter() {
    this._bestScore = load(LS_KEYS.bestScore, 0);
    this._pulsePhase = 0;
    this._kraken = new Kraken(CANVAS_WIDTH / 2 - 48, CANVAS_HEIGHT * 0.6 - 48);

    // Generate ambient bubbles
    this._bubbles = [];
    for (let i = 0; i < 12; i++) {
      this._bubbles.push({
        x: Math.random() * CANVAS_WIDTH,
        y: CANVAS_HEIGHT + Math.random() * 200,
        speed: 15 + Math.random() * 25,
        size: 2 + Math.random() * 4,
        wobble: Math.random() * Math.PI * 2,
      });
    }

    this._inputCleanup = this.game.input.onInput((event) => {
      this.onInput(event);
    });

    // Start menu music
    if (this.game.music) this.game.music.play('menu');
  }

  exit() {
    if (this._inputCleanup) {
      this._inputCleanup();
      this._inputCleanup = null;
    }
  }

  onInput(event) {
    // Handle 'm' key mute toggle
    if (event.type === 'mute') {
      this.game.audio.toggleMute();
      return;
    }

    if (event.type === 'down' || (event.type === 'key' && (event.key === 'enter' || event.key === 'space'))) {
      // Check mute toggle (top-right 48×48)
      if (event.type === 'down' && event.x >= CANVAS_WIDTH - 56 && event.y <= 56) {
        this.game.audio.toggleMute();
        this.game.audio.playClick();
        return;
      }

      this.game.audio.playClick();
      this.game.sceneManager.replace(SCENES.LEVEL_INTRO, {
        level: 1,
        score: 0,
        bestScore: this._bestScore,
        streak: 0,
      });
    }
  }

  update(dt) {
    this._pulsePhase += dt * 0.001;
    this._kraken.update(dt);

    // Animate bubbles
    const dtSec = dt / 1000;
    for (const b of this._bubbles) {
      b.y -= b.speed * dtSec;
      b.wobble += dtSec * 2;
      if (b.y < -20) {
        b.y = CANVAS_HEIGHT + 10;
        b.x = Math.random() * CANVAS_WIDTH;
      }
    }
  }

  render(ctx) {
    const cx = CANVAS_WIDTH / 2;

    // Animated ocean background with stars
    this.game.renderer.drawOceanBackground(this._pulsePhase, {
      shoreLine: 0.35,
      stars: true,
    });

    // Bubbles
    ctx.save();
    for (const b of this._bubbles) {
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = '#88bbdd';
      ctx.lineWidth = 1;
      const bx = b.x + Math.sin(b.wobble) * 8;
      ctx.beginPath();
      ctx.arc(bx, b.y, b.size, 0, Math.PI * 2);
      ctx.stroke();
      // Highlight
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = '#aaddff';
      ctx.beginPath();
      ctx.arc(bx - b.size * 0.3, b.y - b.size * 0.3, b.size * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Title panel
    this.game.renderer.drawPanel(cx - 180, 70, 360, 110, {
      fill: 'rgba(8,16,32,0.8)',
      border: '#ffd700',
      radius: 12,
    });

    // Title text with glow
    ctx.save();
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 32px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KRAKEN', cx, 108);
    ctx.shadowBlur = 10;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('MEMORY-SMASH', cx, 145);
    ctx.restore();

    // Subtitle
    ctx.fillStyle = '#88aacc';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Train the Kraken which houses to smash!', cx, 210);

    // Best score panel
    if (this._bestScore > 0) {
      this.game.renderer.drawPanel(cx - 90, 232, 180, 32, {
        fill: 'rgba(20,60,20,0.7)',
        border: '#44cc44',
      });
      ctx.fillStyle = '#44cc44';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Best: ${this._bestScore}`, cx, 248);
    }

    // Kraken character
    this._kraken.render(ctx, this.game.assets);

    // Start button
    const pulse = 0.7 + 0.3 * Math.sin(this._pulsePhase * 6);
    const btnY = CANVAS_HEIGHT * 0.78;
    this.game.renderer.drawPanel(cx - 120, btnY - 22, 240, 44, {
      fill: `rgba(60,40,0,${0.5 + pulse * 0.3})`,
      border: '#ffd700',
      radius: 22,
    });
    ctx.save();
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 8 * pulse;
    ctx.fillStyle = `rgba(255, 215, 0, ${pulse})`;
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TAP TO START', cx, btnY);
    ctx.restore();

    // Mute toggle top-right
    this.game.renderer.drawPanel(CANVAS_WIDTH - 48, 8, 40, 40, {
      fill: 'rgba(10,20,40,0.7)',
      border: this.game.audio.isMuted() ? '#cc4444' : '#44cc44',
      radius: 8,
    });
    ctx.fillStyle = this.game.audio.isMuted() ? '#cc4444' : '#44cc44';
    ctx.font = '18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(this.game.audio.isMuted() ? '🔇' : '🔊', CANVAS_WIDTH - 28, 30);

    // Instructions at bottom
    this.game.renderer.drawPanel(cx - 160, CANVAS_HEIGHT - 45, 320, 28, {
      fill: 'rgba(8,16,32,0.6)',
      border: '#334455',
    });
    ctx.fillStyle = '#668899';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Watch → Remember → Tap in order!', cx, CANVAS_HEIGHT - 31);
  }
}
