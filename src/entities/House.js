import { pointInRect } from '../utils/helpers.js';

/**
 * Colour palettes per damage level (pixel-art style).
 * Each palette: [wall, wallShadow, roof, roofHighlight, door, window, trim]
 */
const PALETTES = [
  // Pristine — warm wood tones
  ['#c4956a', '#a07050', '#b83030', '#d04848', '#5a3a20', '#8ecae6', '#8B6540'],
  // Cracked — faded, desaturated
  ['#9a8070', '#6e5a48', '#884428', '#a05838', '#3a2a18', '#6688aa', '#6e5540'],
  // Smashed — dark rubble
  ['#5a5050', '#3a3434', '#4a3028', '#5a3a30', '#2a1a10', '#445566', '#4a3a30'],
];

export class House {
  /** @type {number} */
  id;
  /** @type {number} */
  x;
  /** @type {number} */
  y;
  /** @type {number} */
  width;
  /** @type {number} */
  height;
  /** @type {0|1|2} */
  damage = 0;
  /** @type {boolean} */
  highlighted = false;

  /**
   * @param {number} id
   * @param {number} x
   * @param {number} y
   * @param {number} [width=64]
   * @param {number} [height=64]
   */
  constructor(id, x, y, width = 64, height = 64) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this._flashColor = null;
    this._flashTimer = 0;
  }

  /** @returns {{x: number, y: number, w: number, h: number}} */
  get hitBox() {
    return { x: this.x, y: this.y, w: this.width, h: this.height };
  }

  /**
   * Render the house onto the canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../systems/AssetLoader.js').AssetLoader} [assets]
   */
  render(ctx, assets) {
    // Try to draw the sprite from the asset loader first
    if (assets && typeof assets.get === 'function') {
      const spriteKeys = ['house-wood', 'house-stone', 'house-tower'];
      const sprite = assets.get(spriteKeys[this.damage]);
      if (sprite && !sprite._isFallback) {
        ctx.drawImage(sprite, this.x, this.y, this.width, this.height);
        this._renderHighlight(ctx);
        this._renderFlash(ctx);
        return;
      }
    }

    // Procedural pixel-art house
    this._renderProceduralHouse(ctx);
    this._renderHighlight(ctx);
    this._renderFlash(ctx);
  }

  /** Draw the procedural pixel-art house fallback. */
  _renderProceduralHouse(ctx) {
    const { x, y, width: w, height: h } = this;
    const pal = PALETTES[this.damage];
    const [wall, wallShd, roof, roofHi, door, win, trim] = pal;

    const u = w / 16; // pixel unit

    // --- Wall body (bottom ~60% of house) ---
    const wallTop = y + h * 0.4;
    const wallH = h * 0.6;

    // Main wall fill
    ctx.fillStyle = wall;
    ctx.fillRect(x + u, wallTop, w - 2 * u, wallH);

    // Wall shadow (left and bottom edge)
    ctx.fillStyle = wallShd;
    ctx.fillRect(x, wallTop, u, wallH);                       // left edge
    ctx.fillRect(x + w - u, wallTop, u, wallH);               // right edge
    ctx.fillRect(x, y + h - u, w, u);                         // bottom edge

    // Horizontal plank lines for wood texture
    ctx.fillStyle = wallShd;
    for (let py = wallTop + u * 3; py < y + h - u; py += u * 3) {
      ctx.fillRect(x + u, py, w - 2 * u, 1);
    }

    // --- Roof (top ~45%, triangular) ---
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - u * 2, wallTop + u);          // left overhang
    ctx.lineTo(x + w / 2, y);                     // peak
    ctx.lineTo(x + w + u * 2, wallTop + u);       // right overhang
    ctx.closePath();
    ctx.fill();

    // Roof highlight stripe
    ctx.fillStyle = roofHi;
    ctx.beginPath();
    ctx.moveTo(x + u * 2, wallTop - u);
    ctx.lineTo(x + w / 2, y + u * 2);
    ctx.lineTo(x + w - u * 2, wallTop - u);
    ctx.closePath();
    ctx.fill();

    // Roof trim line
    ctx.fillStyle = trim;
    ctx.fillRect(x - u * 2, wallTop, w + u * 4, u);

    // --- Door (bottom center) ---
    const doorW = w * 0.22;
    const doorH = wallH * 0.48;
    const doorX = x + w / 2 - doorW / 2;
    const doorY = y + h - doorH - u;
    ctx.fillStyle = door;
    ctx.fillRect(doorX, doorY, doorW, doorH);
    // Door knob
    ctx.fillStyle = '#daa520';
    ctx.fillRect(doorX + doorW * 0.7, doorY + doorH * 0.5, u * 0.8, u * 0.8);

    // --- Windows (two, flanking door) ---
    const winSize = w * 0.16;
    const winY = wallTop + wallH * 0.18;

    // Left window
    ctx.fillStyle = win;
    ctx.fillRect(x + u * 2.5, winY, winSize, winSize);
    ctx.fillStyle = trim;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + u * 2.5, winY, winSize, winSize);
    // Window cross
    ctx.beginPath();
    ctx.moveTo(x + u * 2.5 + winSize / 2, winY);
    ctx.lineTo(x + u * 2.5 + winSize / 2, winY + winSize);
    ctx.moveTo(x + u * 2.5, winY + winSize / 2);
    ctx.lineTo(x + u * 2.5 + winSize, winY + winSize / 2);
    ctx.stroke();

    // Right window
    const rWinX = x + w - u * 2.5 - winSize;
    ctx.fillStyle = win;
    ctx.fillRect(rWinX, winY, winSize, winSize);
    ctx.strokeStyle = trim;
    ctx.strokeRect(rWinX, winY, winSize, winSize);
    ctx.beginPath();
    ctx.moveTo(rWinX + winSize / 2, winY);
    ctx.lineTo(rWinX + winSize / 2, winY + winSize);
    ctx.moveTo(rWinX, winY + winSize / 2);
    ctx.lineTo(rWinX + winSize, winY + winSize / 2);
    ctx.stroke();

    // --- Damage cracks (for damage > 0) ---
    if (this.damage >= 1) {
      ctx.strokeStyle = '#2a1a0a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.3, wallTop + wallH * 0.2);
      ctx.lineTo(x + w * 0.4, wallTop + wallH * 0.5);
      ctx.lineTo(x + w * 0.35, wallTop + wallH * 0.7);
      ctx.stroke();
    }
    if (this.damage >= 2) {
      ctx.strokeStyle = '#1a0a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.7, wallTop + wallH * 0.1);
      ctx.lineTo(x + w * 0.55, wallTop + wallH * 0.45);
      ctx.lineTo(x + w * 0.65, wallTop + wallH * 0.8);
      ctx.stroke();
      // Rubble at base
      ctx.fillStyle = '#5a4a3a';
      for (let i = 0; i < 4; i++) {
        const rx = x + w * 0.2 + i * w * 0.18;
        const ry = y + h - u * 2 + Math.sin(i * 3) * u;
        ctx.fillRect(rx, ry, u * 1.5, u);
      }
    }
  }

  /** Draw the pulsing gold highlight when targeted. */
  _renderHighlight(ctx) {
    if (!this.highlighted) return;

    const pulse = 0.4 + 0.6 * Math.sin(Date.now() / 200);
    ctx.save();
    ctx.strokeStyle = '#ffd700';
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 12 * pulse;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 3;
    ctx.strokeRect(this.x - 4, this.y - 4, this.width + 8, this.height + 8);

    // Upward arrow indicator above house
    const arrowX = this.x + this.width / 2;
    const arrowY = this.y - 14 - Math.sin(Date.now() / 300) * 4;
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.moveTo(arrowX, arrowY - 6);
    ctx.lineTo(arrowX - 6, arrowY + 4);
    ctx.lineTo(arrowX + 6, arrowY + 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /** Draw colour flash overlay (correct/wrong feedback). */
  _renderFlash(ctx) {
    if (!this._flashColor || this._flashTimer <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(0.5, this._flashTimer / 200);
    ctx.fillStyle = this._flashColor;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.restore();
  }

  /**
   * Is the given point inside this house?
   * @param {number} px
   * @param {number} py
   * @returns {boolean}
   */
  containsPoint(px, py) {
    return pointInRect(px, py, this.hitBox);
  }

  /** Full smash — set damage to maximum. */
  smash() {
    this.damage = 2;
  }

  /** Crack — increment damage by 1, max 2. */
  crack() {
    if (this.damage < 2) this.damage++;
  }

  /** Reset to pristine state. */
  reset() {
    this.damage = 0;
    this.highlighted = false;
  }

  /**
   * Set highlight state.
   * @param {boolean} bool
   */
  setHighlighted(bool) {
    this.highlighted = bool;
  }

  /**
   * Flash a colour overlay for a duration.
   * @param {string} color
   * @param {number} [duration=300]
   */
  flash(color, duration = 300) {
    this._flashColor = color;
    this._flashTimer = duration;
  }

  /**
   * Update per-frame animation state.
   * @param {number} dt - milliseconds since last update
   */
  update(dt) {
    if (this._flashTimer > 0) {
      this._flashTimer -= dt;
      if (this._flashTimer <= 0) {
        this._flashColor = null;
        this._flashTimer = 0;
      }
    }
  }
}

/**
 * Layout houses according to the level-design algorithm.
 *  3 houses → single centered row
 *  4 houses → 2 rows: 2 top, 2 bottom (staggered)
 *  5 houses → 2 rows: 3 top, 2 bottom (staggered)
 *  6 houses → 2 rows: 3 top, 3 bottom (staggered)
 *
 * @param {number} count
 * @param {number} canvasW
 * @param {number} canvasH
 * @returns {{ id: number, x: number, y: number, w: number, h: number }[]}
 */
export function layoutHouses(count, canvasW, canvasH) {
  const rows = count <= 3 ? 1 : 2;
  const perRow = Math.ceil(count / rows);
  const houseSize = Math.min(canvasW / (perRow + 1), canvasH * 0.2);
  const gap = houseSize * 0.3;
  const houses = [];

  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const rowCount = row === 0 ? perRow : count - perRow;
    const rowWidth = rowCount * houseSize + (rowCount - 1) * gap;
    const startX = (canvasW - rowWidth) / 2;
    const x = startX + col * (houseSize + gap);
    const y = canvasH * 0.15 + row * (houseSize + gap);

    houses.push({ id: i, x, y, w: houseSize, h: houseSize });
  }

  return houses;
}


