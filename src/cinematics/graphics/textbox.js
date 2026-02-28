/**
 * textbox.js — Procedural text box frame generator for cinematics.
 *
 * Generates pixel-art styled text box frames that can be drawn
 * beneath dialogue text. Cached as off-screen canvases.
 */

/** Cache for generated text box frames */
const frameCache = new Map();

/**
 * Generate a text box frame canvas.
 * @param {number} width
 * @param {number} height
 * @param {Object} [options]
 * @param {string} [options.borderColor='#4466aa']
 * @param {string} [options.bgColor='rgba(0, 0, 0, 0.8)']
 * @param {number} [options.borderWidth=3]
 * @param {number} [options.cornerSize=8]
 * @returns {HTMLCanvasElement}
 */
export function generateTextBoxFrame(width, height, options = {}) {
  const {
    borderColor = '#4466aa',
    bgColor = 'rgba(0, 0, 0, 0.8)',
    borderWidth = 3,
    cornerSize = 8,
  } = options;

  const cacheKey = `${width}-${height}-${borderColor}-${bgColor}`;
  if (frameCache.has(cacheKey)) {
    return frameCache.get(cacheKey);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Background fill
  ctx.fillStyle = bgColor;
  ctx.fillRect(cornerSize, 0, width - cornerSize * 2, height);
  ctx.fillRect(0, cornerSize, width, height - cornerSize * 2);
  ctx.fillRect(cornerSize, cornerSize, width - cornerSize * 2, height - cornerSize * 2);

  // Rounded corners (pixel art style — 45° cuts)
  ctx.fillRect(cornerSize / 2, cornerSize / 2, cornerSize / 2, cornerSize / 2);
  ctx.fillRect(width - cornerSize, cornerSize / 2, cornerSize / 2, cornerSize / 2);
  ctx.fillRect(cornerSize / 2, height - cornerSize, cornerSize / 2, cornerSize / 2);
  ctx.fillRect(width - cornerSize, height - cornerSize, cornerSize / 2, cornerSize / 2);

  // Border - top
  ctx.fillStyle = borderColor;
  ctx.fillRect(cornerSize, 0, width - cornerSize * 2, borderWidth);

  // Border - bottom
  ctx.fillRect(cornerSize, height - borderWidth, width - cornerSize * 2, borderWidth);

  // Border - left
  ctx.fillRect(0, cornerSize, borderWidth, height - cornerSize * 2);

  // Border - right
  ctx.fillRect(width - borderWidth, cornerSize, borderWidth, height - cornerSize * 2);

  // Corner accents (small bright pixels at corners — pixel art decoration)
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.4;
  ctx.fillRect(cornerSize, borderWidth, 4, 2);
  ctx.fillRect(width - cornerSize - 4, borderWidth, 4, 2);
  ctx.fillRect(borderWidth, cornerSize, 2, 4);
  ctx.fillRect(borderWidth, height - cornerSize - 4, 2, 4);
  ctx.globalAlpha = 1;

  frameCache.set(cacheKey, canvas);
  return canvas;
}

/**
 * Generate a speaker name plate canvas.
 * @param {string} name
 * @param {string} [color='#ffffff']
 * @returns {HTMLCanvasElement}
 */
export function generateNamePlate(name, color = '#ffffff') {
  const canvas = document.createElement('canvas');
  // Measure text to size the canvas
  const tempCtx = canvas.getContext('2d');
  tempCtx.font = 'bold 14px monospace';
  const textWidth = tempCtx.measureText(name).width;

  canvas.width = textWidth + 24;
  canvas.height = 24;

  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Border accent
  ctx.fillStyle = color;
  ctx.fillRect(0, canvas.height - 2, canvas.width, 2);

  // Text
  ctx.fillStyle = color;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(name, 12, 5);

  return canvas;
}

/**
 * Clear the frame cache.
 */
export function clearFrameCache() {
  frameCache.clear();
}
