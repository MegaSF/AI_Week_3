/**
 * effects.js — Procedural cinematic visual effects.
 *
 * Particle systems, screen fades, glows, and transition effects
 * for cinematic sequences. All rendered directly to canvas.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../../utils/constants.js';
import { clamp } from '../../utils/helpers.js';

/**
 * @typedef {Object} Particle
 * @property {number} x
 * @property {number} y
 * @property {number} vx
 * @property {number} vy
 * @property {number} life - Remaining life 0..1
 * @property {number} size
 * @property {string} color
 */

/**
 * CinematicEffects — manages and renders visual effects for cinematics.
 */
export class CinematicEffects {
  constructor() {
    /** @type {Particle[]} */
    this._particles = [];

    /** Screen shake state */
    this._shakeIntensity = 0;
    this._shakeDuration = 0;
    this._shakeTimer = 0;

    /** Vignette intensity 0..1 */
    this._vignetteIntensity = 0.3;
  }

  /**
   * Spawn floating particles (used for mood ambiance).
   * @param {string} mood
   * @param {number} count
   */
  spawnMoodParticles(mood, count = 5) {
    const colors = {
      calm: ['#4488cc', '#66aadd'],
      excited: ['#ffaa44', '#ffcc66'],
      angry: ['#ff4444', '#ff6666'],
      sad: ['#4444aa', '#6666cc'],
      mysterious: ['#aa44ff', '#cc66ff'],
    };

    const palette = colors[mood] || colors.calm;

    for (let i = 0; i < count; i++) {
      this._particles.push({
        x: Math.random() * CANVAS_WIDTH,
        y: CANVAS_HEIGHT + Math.random() * 20,
        vx: (Math.random() - 0.5) * 0.3,
        vy: -(0.2 + Math.random() * 0.5),
        life: 1.0,
        size: 2 + Math.random() * 4,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    }
  }

  /**
   * Trigger a screen shake.
   * @param {number} intensity - Pixel displacement
   * @param {number} duration - Duration in ms
   */
  shake(intensity = 3, duration = 200) {
    this._shakeIntensity = intensity;
    this._shakeDuration = duration;
    this._shakeTimer = 0;
  }

  /**
   * Update all effects.
   * @param {number} dt - Delta time in ms
   */
  update(dt) {
    // Update particles
    const dtSec = dt / 1000;
    for (let i = this._particles.length - 1; i >= 0; i--) {
      const p = this._particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dtSec * 0.3;
      if (p.life <= 0 || p.y < -10) {
        this._particles.splice(i, 1);
      }
    }

    // Update shake
    if (this._shakeTimer < this._shakeDuration) {
      this._shakeTimer += dt;
    }
  }

  /**
   * Get current shake offset.
   * @returns {{ x: number, y: number }}
   */
  getShakeOffset() {
    if (this._shakeTimer >= this._shakeDuration) return { x: 0, y: 0 };
    const progress = this._shakeTimer / this._shakeDuration;
    const decay = 1 - progress;
    return {
      x: (Math.random() - 0.5) * this._shakeIntensity * decay * 2,
      y: (Math.random() - 0.5) * this._shakeIntensity * decay * 2,
    };
  }

  /**
   * Draw all active effects.
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    // Draw particles
    for (const p of this._particles) {
      ctx.globalAlpha = clamp(p.life, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw vignette
    this.#drawVignette(ctx);
  }

  /**
   * Draw a vignette overlay (dark edges).
   */
  #drawVignette(ctx) {
    if (this._vignetteIntensity <= 0) return;

    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;
    const r = Math.max(CANVAS_WIDTH, CANVAS_HEIGHT) * 0.7;

    const grad = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, `rgba(0, 0, 0, ${this._vignetteIntensity})`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  /**
   * Clear all effects.
   */
  clear() {
    this._particles = [];
    this._shakeIntensity = 0;
    this._shakeTimer = this._shakeDuration;
  }
}
