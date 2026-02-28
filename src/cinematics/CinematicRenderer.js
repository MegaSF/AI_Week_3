import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../utils/constants.js';
import { clamp } from '../utils/helpers.js';

/**
 * CinematicRenderer — draws cinematic beats onto the canvas.
 *
 * Handles text rendering, character portraits, setting backgrounds,
 * mood-based colour overlays, and typewriter text animation.
 * This is a rendering helper, not a scene — the CinematicScene drives it.
 */

/** Mood → colour mapping for tinted overlays */
const MOOD_COLORS = {
  calm: 'rgba(20, 60, 120, 0.6)',
  excited: 'rgba(120, 60, 20, 0.6)',
  angry: 'rgba(150, 30, 30, 0.6)',
  sad: 'rgba(40, 40, 80, 0.7)',
  mysterious: 'rgba(60, 20, 100, 0.65)',
};

/** Speaker → display name mapping */
const SPEAKER_NAMES = {
  narrator: '',
  krakenor: 'Krakenor',
  'captain-eldar': 'Captain Eldar',
  'elder-maren': 'Elder Maren',
  'young-pip': 'Pip',
  syrena: 'Syrena',
  'old-barnaby': 'Old Barnaby',
  'captain-vex': 'Captain Vex',
  luminara: 'Luminara',
};

/** Speaker → portrait colour (pixel-art style block colour) */
const SPEAKER_COLORS = {
  narrator: null,
  krakenor: '#2a7a4a',
  'captain-eldar': '#8B7355',
  'elder-maren': '#C0C0C0',
  'young-pip': '#FFD700',
  syrena: '#00CED1',
  'old-barnaby': '#DEB887',
  'captain-vex': '#DC143C',
  luminara: '#FF69B4',
};

export class CinematicRenderer {
  /**
   * Draw a cinematic frame.
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} state - Current cinematic state from CinematicEngine
   * @param {import('./storyParser.js').StoryBeat} state.beat
   * @param {import('./storyParser.js').StoryMeta} state.meta
   * @param {number} state.beatProgress - 0..1 how far through the beat
   * @param {number} state.typewriterChars - How many characters to show
   * @param {number} state.fadeAlpha - 0..1 for fade in/out
   * @param {number} state.beatIndex - Current beat index (0-based)
   * @param {number} state.totalBeats - Total number of beats
   */
  draw(ctx, state) {
    const { beat, meta, beatProgress, typewriterChars, fadeAlpha, beatIndex, totalBeats } = state;

    ctx.save();

    // 1. Background — mood-tinted gradient
    this.#drawBackground(ctx, beat.mood, meta.setting);

    // 2. Setting text (small, at top)
    if (meta.setting && beatIndex === 0 && beatProgress < 0.3) {
      this.#drawSettingText(ctx, meta.setting, beatProgress / 0.3);
    }

    // 3. Character portrait area
    if (beat.speaker !== 'narrator') {
      this.#drawPortrait(ctx, beat.speaker, beat.mood);
    }

    // 4. Text box with typewriter text
    this.#drawTextBox(ctx, beat, typewriterChars);

    // 5. Speaker name
    this.#drawSpeakerName(ctx, beat.speaker);

    // 6. Progress dots
    this.#drawProgressDots(ctx, beatIndex, totalBeats);

    // 7. Skip hint
    this.#drawSkipHint(ctx);

    // 8. Fade overlay
    if (fadeAlpha < 1) {
      ctx.fillStyle = `rgba(0, 0, 0, ${1 - fadeAlpha})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    ctx.restore();
  }

  /**
   * Draw mood-tinted background.
   */
  #drawBackground(ctx, mood, _setting) {
    // Dark base
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Mood overlay
    const moodColor = MOOD_COLORS[mood] || MOOD_COLORS.calm;
    ctx.fillStyle = moodColor;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle wave pattern at bottom (ocean theme)
    ctx.strokeStyle = 'rgba(100, 180, 255, 0.15)';
    ctx.lineWidth = 2;
    for (let wave = 0; wave < 3; wave++) {
      const baseY = CANVAS_HEIGHT - 80 + wave * 20;
      ctx.beginPath();
      for (let x = 0; x <= CANVAS_WIDTH; x += 4) {
        const y = baseY + Math.sin((x + wave * 40) * 0.02) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  /**
   * Draw the setting description at the top.
   */
  #drawSettingText(ctx, setting, alpha) {
    ctx.globalAlpha = clamp(alpha, 0, 1) * 0.7;
    ctx.fillStyle = '#aabbcc';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Word-wrap the setting text
    const maxWidth = CANVAS_WIDTH - 60;
    const words = setting.split(' ');
    let line = '';
    let y = 30;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth) {
        ctx.fillText(line, CANVAS_WIDTH / 2, y);
        line = word;
        y += 16;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, CANVAS_WIDTH / 2, y);

    ctx.globalAlpha = 1;
  }

  /**
   * Draw a pixel-art style character portrait.
   */
  #drawPortrait(ctx, speaker, mood) {
    const color = SPEAKER_COLORS[speaker] || '#888888';
    const portraitX = 30;
    const portraitY = 200;
    const size = 80;

    // Portrait background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(portraitX - 4, portraitY - 4, size + 8, size + 8);

    // Portrait block colour
    ctx.fillStyle = color;
    ctx.fillRect(portraitX, portraitY, size, size);

    // Simple pixel-art face (8x8 grid scaled up)
    const px = size / 8;
    ctx.fillStyle = '#ffffff';

    // Eyes
    ctx.fillRect(portraitX + px * 2, portraitY + px * 3, px, px);
    ctx.fillRect(portraitX + px * 5, portraitY + px * 3, px, px);

    // Mouth varies by mood
    ctx.fillStyle = '#ffffff';
    if (mood === 'excited' || mood === 'calm') {
      // Smile
      ctx.fillRect(portraitX + px * 2, portraitY + px * 5, px, px);
      ctx.fillRect(portraitX + px * 3, portraitY + px * 6, px * 2, px);
      ctx.fillRect(portraitX + px * 5, portraitY + px * 5, px, px);
    } else if (mood === 'angry') {
      // Frown
      ctx.fillRect(portraitX + px * 2, portraitY + px * 6, px, px);
      ctx.fillRect(portraitX + px * 3, portraitY + px * 5, px * 2, px);
      ctx.fillRect(portraitX + px * 5, portraitY + px * 6, px, px);
    } else if (mood === 'sad') {
      // Down mouth
      ctx.fillRect(portraitX + px * 3, portraitY + px * 6, px * 2, px);
    } else {
      // Neutral / mysterious
      ctx.fillRect(portraitX + px * 2, portraitY + px * 5, px * 4, px);
    }

    // Mood indicator glow
    ctx.shadowColor = color;
    ctx.shadowBlur = mood === 'mysterious' ? 15 : 8;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(portraitX - 2, portraitY - 2, size + 4, size + 4);
    ctx.shadowBlur = 0;
  }

  /**
   * Draw the text box with typewriter-revealed text.
   */
  #drawTextBox(ctx, beat, typewriterChars) {
    const boxX = 20;
    const boxY = 420;
    const boxW = CANVAS_WIDTH - 40;
    const boxH = 200;

    // Box background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(boxX, boxY, boxW, boxH);

    // Box border
    ctx.strokeStyle = 'rgba(150, 180, 220, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Typewriter text
    const displayText = beat.text.slice(0, typewriterChars);
    ctx.fillStyle = '#e0e8f0';
    ctx.font = '16px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Word-wrap
    const maxWidth = boxW - 30;
    const words = displayText.split(' ');
    let line = '';
    let y = boxY + 40;
    const lineHeight = 24;

    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth) {
        ctx.fillText(line, boxX + 15, y);
        line = word;
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, boxX + 15, y);

    // Blinking cursor after last character
    if (typewriterChars < beat.text.length) {
      const cursorX = boxX + 15 + ctx.measureText(line).width + 2;
      if (Math.floor(Date.now() / 400) % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cursorX, y, 8, 18);
      }
    }
  }

  /**
   * Draw the speaker name label.
   */
  #drawSpeakerName(ctx, speaker) {
    const name = SPEAKER_NAMES[speaker];
    if (!name) return;

    const labelX = 20;
    const labelY = 400;

    // Set font first so measureText is accurate
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const nameWidth = ctx.measureText(name).width;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(labelX, labelY, nameWidth + 30, 24);

    ctx.fillStyle = SPEAKER_COLORS[speaker] || '#ffffff';
    ctx.fillText(name, labelX + 15, labelY + 5);
  }

  /**
   * Draw progress dots showing current beat position.
   */
  #drawProgressDots(ctx, currentBeat, totalBeats) {
    const dotSize = 6;
    const spacing = 14;
    const totalWidth = totalBeats * spacing;
    const startX = (CANVAS_WIDTH - totalWidth) / 2;
    const y = CANVAS_HEIGHT - 30;

    for (let i = 0; i < totalBeats; i++) {
      ctx.beginPath();
      ctx.arc(startX + i * spacing + dotSize / 2, y, dotSize / 2, 0, Math.PI * 2);
      if (i === currentBeat) {
        ctx.fillStyle = '#ffffff';
      } else if (i < currentBeat) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      }
      ctx.fill();
    }
  }

  /**
   * Draw skip/advance hint text.
   */
  #drawSkipHint(ctx) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Tap to advance · Hold to skip', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 8);
  }
}
