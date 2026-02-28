import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../utils/constants.js';

export class Renderer {
  /** @type {HTMLCanvasElement} */
  #canvas;
  /** @type {CanvasRenderingContext2D} */
  #ctx;
  #shakeIntensity = 0;

  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.#canvas = canvas;
    this.#canvas.width = CANVAS_WIDTH;
    this.#canvas.height = CANVAS_HEIGHT;
    this.#ctx = canvas.getContext('2d');
    this.#ctx.imageSmoothingEnabled = false;
  }

  /** @returns {CanvasRenderingContext2D} */
  get ctx() {
    return this.#ctx;
  }

  /** Fill entire canvas with the deep-ocean background colour. */
  clear() {
    this.#ctx.fillStyle = '#0a1628';
    this.#ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  /**
   * Draw an animated ocean background with gradient sky, layered waves, and subtle foam.
   * @param {number} time — elapsed time for animation (typically scene._pulsePhase or accumulated dt)
   * @param {object} [options]
   * @param {number} [options.shoreLine=0.55] — vertical ratio where shore/wave zone starts
   * @param {boolean} [options.stars=false] — show twinkling stars in the sky
   */
  drawOceanBackground(time, options = {}) {
    const ctx = this.#ctx;
    const W = CANVAS_WIDTH;
    const H = CANVAS_HEIGHT;
    const shore = options.shoreLine ?? 0.55;
    const showStars = options.stars ?? false;

    // --- Sky / deep ocean gradient ---
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, '#050d1a');
    skyGrad.addColorStop(0.15, '#0a1628');
    skyGrad.addColorStop(shore - 0.1, '#0d2040');
    skyGrad.addColorStop(shore, '#0e2a50');
    skyGrad.addColorStop(shore + 0.15, '#0a2040');
    skyGrad.addColorStop(1, '#061428');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // --- Stars ---
    if (showStars) {
      ctx.save();
      for (let i = 0; i < 30; i++) {
        // Deterministic star positions from index
        const sx = ((i * 137.5) % W);
        const sy = ((i * 73.1) % (H * shore * 0.7));
        const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(time * 1.5 + i * 2.3));
        ctx.globalAlpha = twinkle * 0.6;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
      ctx.restore();
    }

    // --- Layered waves ---
    const waveColors = [
      { color: '#0a2244', alpha: 0.6, amp: 10, freq: 0.015, speed: 0.5, yOff: 0 },
      { color: '#0e2a55', alpha: 0.5, amp: 8, freq: 0.02, speed: 0.7, yOff: 20 },
      { color: '#0d2850', alpha: 0.4, amp: 12, freq: 0.012, speed: 0.3, yOff: 45 },
      { color: '#102a55', alpha: 0.35, amp: 6, freq: 0.025, speed: 0.9, yOff: 70 },
      { color: '#0a2040', alpha: 0.3, amp: 8, freq: 0.018, speed: 0.6, yOff: 100 },
    ];

    const waveBaseY = H * shore;

    for (const wave of waveColors) {
      ctx.save();
      ctx.globalAlpha = wave.alpha;
      ctx.fillStyle = wave.color;
      ctx.beginPath();
      ctx.moveTo(0, H);

      for (let x = 0; x <= W; x += 3) {
        const y = waveBaseY + wave.yOff +
          Math.sin(x * wave.freq + time * wave.speed) * wave.amp +
          Math.sin(x * wave.freq * 1.5 + time * wave.speed * 0.8) * wave.amp * 0.5;
        ctx.lineTo(x, y);
      }

      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // --- Foam / whitecap highlights on the primary wave ---
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#88bbdd';
    for (let x = 0; x < W; x += 20) {
      const foamY = waveBaseY +
        Math.sin(x * 0.015 + time * 0.5) * 10 - 3;
      const foamW = 8 + Math.sin(x * 0.1 + time) * 4;
      ctx.fillRect(x, foamY, foamW, 2);
    }
    ctx.restore();

    // --- Caustic light beams underwater ---
    ctx.save();
    ctx.globalAlpha = 0.03;
    ctx.fillStyle = '#4488aa';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 97 + time * 15) % (W + 40)) - 20;
      const by = waveBaseY + 30;
      const bw = 15 + Math.sin(time + i) * 8;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw * 0.6 + 10, H);
      ctx.lineTo(bx - 10, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Thin wrapper around ctx.drawImage.
   * @param {CanvasImageSource} img
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   */
  drawImage(img, x, y, w, h) {
    this.#ctx.drawImage(img, x, y, w, h);
  }

  /**
   * Draw a filled rectangle.
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {string} color
   */
  drawRect(x, y, w, h, color) {
    this.#ctx.fillStyle = color;
    this.#ctx.fillRect(x, y, w, h);
  }

  /**
   * Draw text on the canvas.
   * @param {string} text
   * @param {number} x
   * @param {number} y
   * @param {object} [options]
   * @param {string} [options.color='#fff']
   * @param {string} [options.font='16px monospace']
   * @param {CanvasTextAlign} [options.align='left']
   * @param {CanvasTextBaseline} [options.baseline='middle']
   */
  drawText(text, x, y, options = {}) {
    const {
      color = '#fff',
      font = '16px monospace',
      align = 'left',
      baseline = 'middle',
    } = options;

    this.#ctx.fillStyle = color;
    this.#ctx.font = font;
    this.#ctx.textAlign = align;
    this.#ctx.textBaseline = baseline;
    this.#ctx.fillText(text, x, y);
  }

  /**
   * Draw a glowing highlight rectangle.
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {string} [color='#ffd700']
   */
  drawHighlight(x, y, w, h, color = '#ffd700') {
    this.#ctx.save();
    this.#ctx.strokeStyle = color;
    this.#ctx.shadowBlur = 15;
    this.#ctx.shadowColor = color;
    this.#ctx.lineWidth = 3;
    this.#ctx.strokeRect(x, y, w, h);
    this.#ctx.restore();
  }

  /**
   * Draw a styled UI panel (rounded rect with border and subtle gradient).
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {object} [options]
   * @param {string} [options.fill='rgba(10,22,40,0.85)']
   * @param {string} [options.border='#334466']
   * @param {number} [options.radius=8]
   */
  drawPanel(x, y, w, h, options = {}) {
    const ctx = this.#ctx;
    // Accept both fill/fillColor and border/borderColor for compatibility
    const fill = options.fill ?? options.fillColor ?? 'rgba(10,22,40,0.85)';
    const border = options.border ?? options.borderColor ?? '#334466';
    const r = options.radius ?? 8;
    const title = options.title ?? null;

    ctx.save();

    // Rounded rect path
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();

    // Fill with subtle gradient
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, fill);
    grad.addColorStop(1, 'rgba(5,10,20,0.9)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Border
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner highlight line at top
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = '#88aacc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + r + 4, y + 1.5);
    ctx.lineTo(x + w - r - 4, y + 1.5);
    ctx.stroke();

    // Title bar
    if (title) {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = border;
      // Title background strip
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + 36);
      ctx.lineTo(x, y + 36);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();

      // Separator line
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 36);
      ctx.lineTo(x + w - 8, y + 36);
      ctx.stroke();

      // Title text
      ctx.globalAlpha = 1;
      ctx.fillStyle = border;
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, x + w / 2, y + 20);
    }

    ctx.restore();
  }

  /**
   * Trigger a screen-shake effect.
   * @param {number} intensity
   */
  shake(intensity) {
    this.#shakeIntensity = intensity;
  }

  /**
   * Begin a new frame — save context, apply shake offset, decay shake.
   */
  beginFrame() {
    this.#ctx.save();

    if (this.#shakeIntensity > 0) {
      const offsetX = (Math.random() - 0.5) * 2 * this.#shakeIntensity;
      const offsetY = (Math.random() - 0.5) * 2 * this.#shakeIntensity;
      this.#ctx.translate(offsetX, offsetY);

      this.#shakeIntensity *= 0.9;
      if (this.#shakeIntensity < 0.5) {
        this.#shakeIntensity = 0;
      }
    }
  }

  /** End frame — restore context. */
  endFrame() {
    this.#ctx.restore();
  }

  /**
   * CSS-scale the canvas to fill the window while keeping a 2:3 aspect ratio.
   * Uses pillar-boxing on wide screens.
   */
  resize() {
    const targetRatio = CANVAS_WIDTH / CANVAS_HEIGHT; // 2:3
    const windowW = window.innerWidth;
    const windowH = window.innerHeight;
    const windowRatio = windowW / windowH;

    let cssW, cssH;

    if (windowRatio > targetRatio) {
      // Window is wider than 2:3 → pillar-box (height-limited)
      cssH = windowH;
      cssW = windowH * targetRatio;
    } else {
      // Window is taller or exact → width-limited
      cssW = windowW;
      cssH = windowW / targetRatio;
    }

    this.#canvas.style.width = `${cssW}px`;
    this.#canvas.style.height = `${cssH}px`;
    this.#canvas.style.position = 'absolute';
    this.#canvas.style.left = `${(windowW - cssW) / 2}px`;
    this.#canvas.style.top = `${(windowH - cssH) / 2}px`;
  }
}
