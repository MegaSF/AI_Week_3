export class Kraken {
  /** @type {number} */
  x;
  /** @type {number} */
  y;
  /** @type {'idle'|'aiming'|'smashing'|'recovering'} */
  state = 'idle';
  /** @type {number} */
  timer = 0;
  /** @type {import('./House.js').House|null} */
  targetHouse = null;
  /** @type {number} */
  width = 96;
  /** @type {number} */
  height = 96;

  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  /**
   * Timer-driven state machine.
   * @param {number} dt — delta-time in ms
   */
  update(dt) {
    if (this.state === 'aiming') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'smashing';
        this.timer = 300;
      }
    } else if (this.state === 'smashing') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'recovering';
        this.timer = 500;
      }
    } else if (this.state === 'recovering') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'idle';
        this.targetHouse = null;
      }
    }
  }

  /**
   * Render the kraken onto the canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../systems/AssetLoader.js').AssetLoader} [assets]
   */
  render(ctx, _assets) {
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    const t = Date.now() / 1000;

    // --- Colour and size by state ---
    let bodyColor, bodyHighlight, tentColor;
    let radius = 38;
    let breathe = Math.sin(t * 2) * 2;

    switch (this.state) {
      case 'idle':
        bodyColor = '#1a8a4a';
        bodyHighlight = '#2ecc71';
        tentColor = '#1a7a42';
        break;
      case 'aiming':
        bodyColor = '#c9a800';
        bodyHighlight = '#f1c40f';
        tentColor = '#b89a00';
        radius = 40;
        breathe = Math.sin(t * 6) * 3; // tenser breathing
        break;
      case 'smashing':
        bodyColor = '#c0392b';
        bodyHighlight = '#e74c3c';
        tentColor = '#a93226';
        radius = 42;
        breathe = 0;
        break;
      case 'recovering':
        bodyColor = '#1a8a4a';
        bodyHighlight = '#2ecc71';
        tentColor = '#1a7a42';
        radius = 34;
        breathe = Math.sin(t * 1.5) * 1;
        break;
    }

    const r = radius + breathe;

    // --- Underwater shadow ---
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r + 12, r * 1.1, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- Tentacles (drawn behind body) ---
    this._renderTentacles(ctx, cx, cy, r, tentColor, t);

    // --- Body (layered circles for depth) ---
    // Outer ring (shadow)
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();

    // Main body
    const bodyGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    bodyGrad.addColorStop(0, bodyHighlight);
    bodyGrad.addColorStop(0.7, bodyColor);
    bodyGrad.addColorStop(1, this._darken(bodyColor, 0.6));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Specular highlight
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.25, cy - r * 0.3, r * 0.3, r * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Spots / texture bumps
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = bodyHighlight;
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + 0.5;
      const dist = r * 0.5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // --- Eyes ---
    this._renderEyes(ctx, cx, cy, r, t);

    // --- Mouth ---
    this._renderMouth(ctx, cx, cy, r);
  }

  /** Draw Kraken's animated tentacles. */
  _renderTentacles(ctx, cx, cy, r, color, t) {
    const tentCount = 6;
    ctx.lineCap = 'round';

    if (this.state === 'smashing' && this.targetHouse) {
      // Attack tentacles reach toward target
      const tx = this.targetHouse.x + this.targetHouse.width / 2;
      const ty = this.targetHouse.y + this.targetHouse.height / 2;

      for (let i = 0; i < tentCount; i++) {
        const spread = (i - (tentCount - 1) / 2) * 12;
        const thick = 4 - Math.abs(i - (tentCount - 1) / 2) * 0.5;

        ctx.strokeStyle = i % 2 === 0 ? color : this._darken(color, 0.8);
        ctx.lineWidth = Math.max(2, thick);

        ctx.beginPath();
        ctx.moveTo(cx + spread, cy + r * 0.5);
        const cp1x = cx + spread * 1.5 + Math.sin(t * 8 + i) * 5;
        const cp1y = cy - r;
        const cp2x = (cx + tx) / 2 + spread * 0.5;
        const cp2y = (cy + ty) / 2 - 20;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tx + spread * 0.3, ty);
        ctx.stroke();

        // Suction cups
        if (thick > 3) {
          ctx.fillStyle = this._darken(color, 0.6);
          const midX = (cx + spread + tx) / 2;
          const midY = (cy + ty) / 2 - 10;
          for (let s = 0; s < 3; s++) {
            const st = 0.3 + s * 0.2;
            const sx = cx + spread + (midX - cx - spread) * st + Math.sin(t * 4 + i + s) * 3;
            const sy = cy + r * 0.5 + (midY - cy - r * 0.5) * st;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else {
      // Idle / aiming / recovering — dangling tentacles with wave
      for (let i = 0; i < tentCount; i++) {
        const baseAngle = Math.PI * 0.3 + (i / (tentCount - 1)) * Math.PI * 0.4;
        const baseX = cx + Math.cos(baseAngle) * r * 0.6 - r * 0.3 + i * (r * 0.2);
        const baseY = cy + r * 0.7;
        const thick = 3.5 - Math.abs(i - (tentCount - 1) / 2) * 0.4;

        const wave1 = Math.sin(t * 2 + i * 0.8) * 10;
        const wave2 = Math.sin(t * 1.5 + i * 1.2) * 8;
        const length = 35 + Math.sin(t * 1.2 + i) * 5;

        ctx.strokeStyle = i % 2 === 0 ? color : this._darken(color, 0.8);
        ctx.lineWidth = Math.max(2, thick);

        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.bezierCurveTo(
          baseX + wave1, baseY + length * 0.4,
          baseX + wave2, baseY + length * 0.7,
          baseX + wave1 * 0.6 + wave2 * 0.4, baseY + length
        );
        ctx.stroke();

        // Suction cups on longer tentacles
        if (thick > 2.5) {
          ctx.fillStyle = this._darken(color, 0.6);
          for (let s = 0; s < 3; s++) {
            const st = 0.3 + s * 0.2;
            const sx = baseX + (wave1 * st + wave2 * (1 - st)) * st;
            const sy = baseY + length * st;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  /** Draw expressive eyes. */
  _renderEyes(ctx, cx, cy, r, t) {
    const eyeSpacing = r * 0.35;
    const eyeY = cy - r * 0.2;
    const eyeR = r * 0.18;

    for (const side of [-1, 1]) {
      const ex = cx + side * eyeSpacing;

      // White sclera
      ctx.fillStyle = '#f0f0e8';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeR, eyeR * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Pupil — looks toward target when aiming/smashing
      let pupilOffX = Math.sin(t * 1.5) * 1.5;
      let pupilOffY = Math.cos(t * 2) * 1;

      if (this.targetHouse && (this.state === 'aiming' || this.state === 'smashing')) {
        const tx = this.targetHouse.x + this.targetHouse.width / 2;
        const ty = this.targetHouse.y + this.targetHouse.height / 2;
        const dx = tx - ex;
        const dy = ty - eyeY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        pupilOffX = (dx / dist) * eyeR * 0.35;
        pupilOffY = (dy / dist) * eyeR * 0.35;
      }

      // Iris
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(ex + pupilOffX, eyeY + pupilOffY, eyeR * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(ex + pupilOffX, eyeY + pupilOffY, eyeR * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Eye shine
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex + pupilOffX - eyeR * 0.15, eyeY + pupilOffY - eyeR * 0.2, eyeR * 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Angry brow when smashing
      if (this.state === 'smashing') {
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ex - eyeR * 1.2, eyeY - eyeR * 1.2 + side * 3);
        ctx.lineTo(ex + eyeR * 1.2, eyeY - eyeR * 1.2 - side * 1);
        ctx.stroke();
      }
    }
  }

  /** Draw mouth based on state. */
  _renderMouth(ctx, cx, cy, r) {
    const my = cy + r * 0.35;

    ctx.strokeStyle = '#0a4a2a';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    switch (this.state) {
      case 'idle':
        // Gentle smile
        ctx.beginPath();
        ctx.arc(cx, my - 4, r * 0.2, 0.1, Math.PI - 0.1);
        ctx.stroke();
        break;
      case 'aiming':
        // Determined grin
        ctx.beginPath();
        ctx.arc(cx, my - 6, r * 0.22, 0.05, Math.PI - 0.05);
        ctx.stroke();
        break;
      case 'smashing':
        // Open mouth — roar
        ctx.fillStyle = '#2a0a0a';
        ctx.beginPath();
        ctx.ellipse(cx, my, r * 0.22, r * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();
        // Teeth
        ctx.fillStyle = '#f0f0e0';
        for (let i = -2; i <= 2; i++) {
          ctx.fillRect(cx + i * 4 - 1.5, my - r * 0.12, 3, 4);
        }
        break;
      case 'recovering':
        // Dazed "o" mouth
        ctx.fillStyle = '#0a4a2a';
        ctx.beginPath();
        ctx.arc(cx, my, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        break;
    }
  }

  /**
   * Darken a hex colour by a multiplier.
   * @param {string} hex
   * @param {number} factor - 0..1
   * @returns {string}
   */
  _darken(hex, factor) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgb(${Math.floor(r * factor)},${Math.floor(g * factor)},${Math.floor(b * factor)})`;
  }

  /**
   * Begin aiming at a house. Only works when idle.
   * @param {import('./House.js').House} house
   */
  aimAt(house) {
    if (this.state === 'idle') {
      this.state = 'aiming';
      this.timer = 400;
      this.targetHouse = house;
    }
  }

  /** @returns {boolean} */
  isIdle() {
    return this.state === 'idle';
  }
}
