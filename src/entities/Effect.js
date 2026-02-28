/**
 * @typedef {object} Particle
 * @property {number} x
 * @property {number} y
 * @property {number} vx
 * @property {number} vy
 * @property {number} life  — remaining life in ms
 * @property {string} color
 * @property {number} gravity
 * @property {number} maxLife
 * @property {number} size
 * @property {number} rotation
 * @property {number} rotSpeed
 * @property {'circle'|'square'|'diamond'|'star'} shape
 */

export class Effect {
  /** @type {string} */
  type;
  /** @type {number} */
  x;
  /** @type {number} */
  y;

  /** @type {Particle[]} */
  #particles = [];
  #done = false;

  /**
   * @param {string} type
   * @param {number} x
   * @param {number} y
   * @param {object} [config]
   * @param {number} [config.lifetime=500]
   * @param {string[]} [config.colors]
   * @param {number} [config.gravity=200]
   * @param {number} [config.speed=80]
   * @param {number} [config.speedVariance=40]
   * @param {number} [config.angleMin=0]
   * @param {number} [config.angleMax=Math.PI*2]
   * @param {number} [config.sizeMin=2]
   * @param {number} [config.sizeMax=5]
   * @param {boolean} [config.glow=false]
   * @param {('circle'|'square'|'diamond'|'star')[]} [config.shapes]
   */
  constructor(type, x, y, config = {}) {
    this.type = type;
    this.x = x;
    this.y = y;
    this._glow = config.glow ?? false;

    const lifetime = config.lifetime ?? 500;
    const colors = config.colors ?? ['#ffffff'];
    const gravity = config.gravity ?? 200;
    const speed = config.speed ?? 80;
    const speedVar = config.speedVariance ?? 40;
    const angleMin = config.angleMin ?? 0;
    const angleMax = config.angleMax ?? Math.PI * 2;
    const sizeMin = config.sizeMin ?? 2;
    const sizeMax = config.sizeMax ?? 5;
    const shapes = config.shapes ?? ['circle', 'square'];

    const count = 10 + Math.floor(Math.random() * 6); // 10-15

    for (let i = 0; i < count; i++) {
      const angle = angleMin + Math.random() * (angleMax - angleMin);
      const spd = speed + Math.random() * speedVar;
      this.#particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: lifetime * (0.5 + Math.random() * 0.5),
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity,
        maxLife: lifetime,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 8,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      });
    }
  }

  /**
   * Update particle positions and lifetime.
   * @param {number} dt — delta-time in ms
   */
  update(dt) {
    const dtSec = dt / 1000;

    for (const p of this.#particles) {
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vy += p.gravity * dtSec;
      p.rotation += p.rotSpeed * dtSec;
      p.life -= dt;
      // Drag
      p.vx *= 0.995;
    }

    if (this.#particles.every((p) => p.life <= 0)) {
      this.#done = true;
    }
  }

  /**
   * Render living particles with varied shapes and optional glow.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();

    if (this._glow) {
      ctx.shadowBlur = 8;
    }

    for (const p of this.#particles) {
      if (p.life <= 0) continue;

      const alpha = Math.max(0, p.life / p.maxLife);
      // Scale down as life fades
      const scale = 0.4 + 0.6 * alpha;
      const sz = p.size * scale;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      if (this._glow) {
        ctx.shadowColor = p.color;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      switch (p.shape) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(0, 0, sz, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'square':
          ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
          break;
        case 'diamond':
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz, 0);
          ctx.lineTo(0, sz);
          ctx.lineTo(-sz, 0);
          ctx.closePath();
          ctx.fill();
          break;
        case 'star':
          this._drawStar(ctx, 0, 0, sz, sz * 0.5, 4);
          ctx.fill();
          break;
      }

      ctx.restore();
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /** Draw a star path. */
  _drawStar(ctx, cx, cy, outerR, innerR, points) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /** @returns {boolean} */
  isDone() {
    return this.#done;
  }

  // ---- static factory methods ----

  /**
   * Smash debris — brown/gray wood chunks with rotation.
   * @param {number} x
   * @param {number} y
   * @returns {Effect}
   */
  static smash(x, y) {
    return new Effect('smash', x, y, {
      lifetime: 500,
      colors: ['#8B4513', '#A0522D', '#D2B48C', '#5c3317', '#888', '#c4956a'],
      gravity: 300,
      speed: 80,
      speedVariance: 60,
      sizeMin: 2,
      sizeMax: 6,
      shapes: ['square', 'diamond', 'square'],
    });
  }

  /**
   * Success sparkle — green/gold glowing particles rising upward.
   * @param {number} x
   * @param {number} y
   * @returns {Effect}
   */
  static success(x, y) {
    return new Effect('success', x, y, {
      lifetime: 800,
      colors: ['#2ecc71', '#ffd700', '#7cfc00', '#ffe066', '#ffffff'],
      gravity: -100,
      speed: 55,
      speedVariance: 40,
      angleMin: -Math.PI,
      angleMax: 0,
      sizeMin: 2,
      sizeMax: 5,
      glow: true,
      shapes: ['star', 'circle', 'diamond'],
    });
  }

  /**
   * Splash — water droplets for game-over / ocean effects.
   * @param {number} x
   * @param {number} y
   * @returns {Effect}
   */
  static splash(x, y) {
    return new Effect('splash', x, y, {
      lifetime: 600,
      colors: ['#4488cc', '#66aadd', '#88ccff', '#aaddff', '#ffffff'],
      gravity: 200,
      speed: 70,
      speedVariance: 50,
      angleMin: -Math.PI * 0.9,
      angleMax: -Math.PI * 0.1,
      sizeMin: 2,
      sizeMax: 4,
      shapes: ['circle', 'circle', 'diamond'],
    });
  }
}
