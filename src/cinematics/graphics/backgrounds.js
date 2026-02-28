/**
 * backgrounds.js — Procedural cinematic background generator.
 *
 * Generates mood-based background canvases for cinematic scenes.
 * Each mood has a unique palette and visual pattern.
 * No external image files needed.
 */

import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../../utils/constants.js';

/** Mood → gradient and pattern definitions */
const MOOD_PALETTES = {
  calm: {
    topColor: '#0a1628',
    bottomColor: '#1a3050',
    accentColor: 'rgba(100, 180, 255, 0.1)',
    particleColor: 'rgba(150, 200, 255, 0.3)',
  },
  excited: {
    topColor: '#281408',
    bottomColor: '#503018',
    accentColor: 'rgba(255, 160, 60, 0.1)',
    particleColor: 'rgba(255, 200, 100, 0.3)',
  },
  angry: {
    topColor: '#280808',
    bottomColor: '#501010',
    accentColor: 'rgba(255, 60, 60, 0.1)',
    particleColor: 'rgba(255, 100, 80, 0.3)',
  },
  sad: {
    topColor: '#080818',
    bottomColor: '#181840',
    accentColor: 'rgba(80, 80, 200, 0.1)',
    particleColor: 'rgba(120, 120, 200, 0.3)',
  },
  mysterious: {
    topColor: '#140828',
    bottomColor: '#301050',
    accentColor: 'rgba(160, 60, 255, 0.1)',
    particleColor: 'rgba(180, 100, 255, 0.3)',
  },
};

/** Cache for generated backgrounds */
const bgCache = new Map();

/**
 * Generate a background canvas for a given mood.
 * @param {string} mood - 'calm' | 'excited' | 'angry' | 'sad' | 'mysterious'
 * @param {number} [seed=0] - Seed for pseudo-random pattern variation
 * @returns {HTMLCanvasElement}
 */
export function generateBackground(mood, seed = 0) {
  const cacheKey = `${mood}-${seed}`;
  if (bgCache.has(cacheKey)) {
    return bgCache.get(cacheKey);
  }

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');

  const palette = MOOD_PALETTES[mood] || MOOD_PALETTES.calm;

  // Gradient background
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, palette.topColor);
  grad.addColorStop(1, palette.bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Accent circles (like bioluminescent orbs)
  const rng = seededRandom(seed);
  for (let i = 0; i < 8; i++) {
    const x = rng() * CANVAS_WIDTH;
    const y = rng() * CANVAS_HEIGHT;
    const r = 30 + rng() * 60;
    const radGrad = ctx.createRadialGradient(x, y, 0, x, y, r);
    radGrad.addColorStop(0, palette.accentColor);
    radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Pixel-art stars / particles
  ctx.fillStyle = palette.particleColor;
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(rng() * CANVAS_WIDTH);
    const y = Math.floor(rng() * CANVAS_HEIGHT * 0.6);
    const s = 1 + Math.floor(rng() * 3);
    ctx.fillRect(x, y, s, s);
  }

  // Ocean waves at bottom
  ctx.strokeStyle = 'rgba(100, 180, 255, 0.12)';
  ctx.lineWidth = 2;
  for (let wave = 0; wave < 4; wave++) {
    const baseY = CANVAS_HEIGHT - 100 + wave * 25;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS_WIDTH; x += 4) {
      const y = baseY + Math.sin((x + wave * 50 + seed * 17) * 0.015) * 10;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  bgCache.set(cacheKey, canvas);
  return canvas;
}

/**
 * Simple seeded pseudo-random number generator (mulberry32).
 * @param {number} seed
 * @returns {() => number} - Returns 0..1
 */
function seededRandom(seed) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Clear the background cache.
 */
export function clearBackgroundCache() {
  bgCache.clear();
}
