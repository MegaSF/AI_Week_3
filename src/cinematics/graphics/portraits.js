/**
 * portraits.js — Procedural pixel-art character portrait generator.
 *
 * Generates 80×80 pixel-art portraits for each story character.
 * All rendering is done to off-screen canvases for caching.
 * No external image files needed.
 */

/** Character visual definitions (pixel grid is 8×8, scaled to 80×80) */
const CHARACTER_DEFS = {
  krakenor: {
    baseColor: '#2a7a4a',
    accentColor: '#1a5a3a',
    eyeColor: '#FFD700',
    features: 'kraken',
  },
  'captain-eldar': {
    baseColor: '#8B7355',
    accentColor: '#6B5335',
    eyeColor: '#4488aa',
    features: 'hat',
  },
  'elder-maren': {
    baseColor: '#9090a0',
    accentColor: '#C0C0C0',
    eyeColor: '#88aa88',
    features: 'crown',
  },
  'young-pip': {
    baseColor: '#FFD700',
    accentColor: '#DDB700',
    eyeColor: '#4466cc',
    features: 'child',
  },
  syrena: {
    baseColor: '#00CED1',
    accentColor: '#008B8B',
    eyeColor: '#ff66ff',
    features: 'witch',
  },
  'old-barnaby': {
    baseColor: '#DEB887',
    accentColor: '#A0866B',
    eyeColor: '#88aa88',
    features: 'beard',
  },
  'captain-vex': {
    baseColor: '#DC143C',
    accentColor: '#8B0000',
    eyeColor: '#FFD700',
    features: 'eyepatch',
  },
  luminara: {
    baseColor: '#FF69B4',
    accentColor: '#FF1493',
    eyeColor: '#ffffff',
    features: 'glow',
  },
};

/** Cache for generated portrait canvases */
const portraitCache = new Map();

/**
 * Draw a pixel at grid position (scaled to portrait size).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} gx - Grid X (0-7)
 * @param {number} gy - Grid Y (0-7)
 * @param {string} color
 * @param {number} px - Pixel size
 */
function drawPixel(ctx, gx, gy, color, px) {
  ctx.fillStyle = color;
  ctx.fillRect(gx * px, gy * px, px, px);
}

/**
 * Draw the base face shape.
 */
function drawBaseFace(ctx, def, px) {
  const { baseColor, accentColor, eyeColor } = def;

  // Head fill (rows 1-6, cols 1-6)
  for (let y = 1; y <= 6; y++) {
    for (let x = 1; x <= 6; x++) {
      drawPixel(ctx, x, y, baseColor, px);
    }
  }

  // Top of head (row 0, cols 2-5)
  for (let x = 2; x <= 5; x++) {
    drawPixel(ctx, x, 0, baseColor, px);
  }

  // Bottom (row 7, cols 2-5)
  for (let x = 2; x <= 5; x++) {
    drawPixel(ctx, x, 7, accentColor, px);
  }

  // Eyes
  drawPixel(ctx, 2, 3, eyeColor, px);
  drawPixel(ctx, 5, 3, eyeColor, px);
}

/**
 * Draw character-specific features.
 */
function drawFeatures(ctx, def, px) {
  switch (def.features) {
    case 'kraken':
      // Tentacle "hair"
      drawPixel(ctx, 0, 6, def.accentColor, px);
      drawPixel(ctx, 7, 6, def.accentColor, px);
      drawPixel(ctx, 0, 7, def.accentColor, px);
      drawPixel(ctx, 7, 7, def.accentColor, px);
      drawPixel(ctx, 1, 7, def.accentColor, px);
      drawPixel(ctx, 6, 7, def.accentColor, px);
      // Mouth - wide grin
      drawPixel(ctx, 2, 5, '#ffffff', px);
      drawPixel(ctx, 3, 5, '#ffffff', px);
      drawPixel(ctx, 4, 5, '#ffffff', px);
      drawPixel(ctx, 5, 5, '#ffffff', px);
      break;

    case 'hat':
      // Fisherman hat
      for (let x = 1; x <= 6; x++) drawPixel(ctx, x, 0, '#554433', px);
      for (let x = 2; x <= 5; x++) drawPixel(ctx, x, -1 + 1, '#665544', px);
      // Wrinkles
      drawPixel(ctx, 3, 5, def.accentColor, px);
      drawPixel(ctx, 4, 5, def.accentColor, px);
      break;

    case 'crown':
      // Elder crown/tiara
      drawPixel(ctx, 2, 0, '#C0C0C0', px);
      drawPixel(ctx, 3, 0, '#FFD700', px);
      drawPixel(ctx, 4, 0, '#FFD700', px);
      drawPixel(ctx, 5, 0, '#C0C0C0', px);
      // Gentle smile
      drawPixel(ctx, 3, 5, '#cc8888', px);
      drawPixel(ctx, 4, 5, '#cc8888', px);
      break;

    case 'child':
      // Messy hair
      drawPixel(ctx, 1, 0, def.accentColor, px);
      drawPixel(ctx, 3, 0, def.accentColor, px);
      drawPixel(ctx, 6, 0, def.accentColor, px);
      // Big smile
      drawPixel(ctx, 2, 5, '#ff6666', px);
      drawPixel(ctx, 3, 6, '#ff6666', px);
      drawPixel(ctx, 4, 6, '#ff6666', px);
      drawPixel(ctx, 5, 5, '#ff6666', px);
      break;

    case 'witch':
      // Kelp hair flowing down
      drawPixel(ctx, 0, 2, '#006666', px);
      drawPixel(ctx, 0, 3, '#006666', px);
      drawPixel(ctx, 0, 4, '#008888', px);
      drawPixel(ctx, 7, 2, '#006666', px);
      drawPixel(ctx, 7, 3, '#006666', px);
      drawPixel(ctx, 7, 4, '#008888', px);
      // Mysterious mouth
      drawPixel(ctx, 3, 5, '#9933cc', px);
      drawPixel(ctx, 4, 5, '#9933cc', px);
      break;

    case 'beard':
      // Big beard
      for (let x = 1; x <= 6; x++) drawPixel(ctx, x, 6, '#aaaaaa', px);
      for (let x = 2; x <= 5; x++) drawPixel(ctx, x, 7, '#999999', px);
      // Spectacles
      drawPixel(ctx, 1, 3, '#aaddff', px);
      drawPixel(ctx, 3, 3, '#aaddff', px);
      drawPixel(ctx, 4, 3, '#aaddff', px);
      drawPixel(ctx, 6, 3, '#aaddff', px);
      break;

    case 'eyepatch':
      // Eyepatch on right eye
      drawPixel(ctx, 5, 3, '#222222', px);
      drawPixel(ctx, 4, 2, '#222222', px);
      drawPixel(ctx, 6, 2, '#222222', px);
      // Gold tooth grin
      drawPixel(ctx, 2, 5, '#ffffff', px);
      drawPixel(ctx, 3, 5, '#FFD700', px);
      drawPixel(ctx, 4, 5, '#ffffff', px);
      drawPixel(ctx, 5, 5, '#ffffff', px);
      break;

    case 'glow':
      // Radiant glow effect (corner highlights)
      drawPixel(ctx, 0, 0, 'rgba(255, 200, 255, 0.5)', px);
      drawPixel(ctx, 7, 0, 'rgba(255, 200, 255, 0.5)', px);
      drawPixel(ctx, 0, 7, 'rgba(200, 255, 255, 0.5)', px);
      drawPixel(ctx, 7, 7, 'rgba(200, 255, 255, 0.5)', px);
      // Serene smile
      drawPixel(ctx, 3, 5, '#ffccee', px);
      drawPixel(ctx, 4, 5, '#ffccee', px);
      break;
  }
}

/**
 * Generate a portrait canvas for a character.
 * @param {string} characterId - e.g. 'krakenor', 'captain-eldar'
 * @param {number} [size=80] - Output canvas size
 * @returns {HTMLCanvasElement}
 */
export function generatePortrait(characterId, size = 80) {
  const cacheKey = `${characterId}-${size}`;
  if (portraitCache.has(cacheKey)) {
    return portraitCache.get(cacheKey);
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const def = CHARACTER_DEFS[characterId];
  if (!def) {
    // Fallback: magenta placeholder
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(0, 0, size, size);
    portraitCache.set(cacheKey, canvas);
    return canvas;
  }

  const px = size / 8;

  drawBaseFace(ctx, def, px);
  drawFeatures(ctx, def, px);

  portraitCache.set(cacheKey, canvas);
  return canvas;
}

/**
 * Get all available character IDs.
 * @returns {string[]}
 */
export function getCharacterIds() {
  return Object.keys(CHARACTER_DEFS);
}

/**
 * Clear the portrait cache (useful for testing).
 */
export function clearPortraitCache() {
  portraitCache.clear();
}
