import { NOTE } from './MusicNotes.js';

/**
 * Procedural music engine for Kraken Memory-Smash.
 *
 * Generates 5 tracks entirely in JavaScript via Web Audio API
 * oscillators and noise buffers — no audio files required.
 *
 * Tracks:
 *   menu          — "Kraken's Cove" (playful, 110 BPM, loops)
 *   gameplay      — "Tentacle Tango" (upbeat, 130 BPM, loops)
 *   levelComplete — "Victory Splash" (triumphant, 140 BPM, no loop)
 *   gameOver      — "Deep Blue" (reflective, 80 BPM, no loop)
 *   boss          — "Kraken Unleashed" (intense, 150 BPM, loops)
 *
 * @see knowledge/music-design.md
 */
export class MusicEngine {
  /** @type {import('./Audio.js').Audio} */
  #audio = null;

  /** @type {{ name: string, loopTimer: number | null } | null} */
  #currentTrack = null;

  /** @type {Map<string, object>} */
  #tracks = new Map();

  /** @type {boolean} */
  #isPlaying = false;

  constructor(audioSystem) {
    this.#audio = audioSystem;
  }

  // ── Lifecycle ─────────────────────────────────────────────────

  /** Register all track definitions. */
  init() {
    this.#tracks.set('menu', TRACK_MENU);
    this.#tracks.set('gameplay', TRACK_GAMEPLAY);
    this.#tracks.set('levelComplete', TRACK_LEVEL_COMPLETE);
    this.#tracks.set('gameOver', TRACK_GAME_OVER);
    this.#tracks.set('boss', TRACK_BOSS);
  }

  // ── Playback control ──────────────────────────────────────────

  /**
   * Start or switch to a named track. Cross-fades if another
   * track is currently playing.
   */
  play(trackName, { fadeIn = 0.5, fadeOut = 0.5 } = {}) {
    if (!this.#audio.isReady) return;
    if (this.#currentTrack?.name === trackName) return;

    const trackDef = this.#tracks.get(trackName);
    if (!trackDef) {
      console.warn(`Unknown music track: ${trackName}`);
      return;
    }

    if (this.#currentTrack) {
      this.#fadeOut(this.#currentTrack, fadeOut);
    }

    const newTrack = this.#startTrack(trackDef, trackName, fadeIn);
    this.#currentTrack = newTrack;
    this.#isPlaying = true;
  }

  /** Stop all music with optional fade. */
  stop(fadeOut = 0.5) {
    if (this.#currentTrack) {
      this.#fadeOut(this.#currentTrack, fadeOut);
      this.#currentTrack = null;
    }
    this.#isPlaying = false;
  }

  /** Duck music volume (e.g. during Show Phase). */
  duck(targetGain = 0.15, duration = 0.3) {
    const bus = this.#audio.musicBus;
    if (!bus) return;
    const now = this.#audio.ctx.currentTime;
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(targetGain, now + duration);
  }

  /** Restore music volume after duck. */
  unduck(duration = 0.3) {
    const bus = this.#audio.musicBus;
    if (!bus) return;
    const now = this.#audio.ctx.currentTime;
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(0.4, now + duration);
  }

  get isPlaying() {
    return this.#isPlaying;
  }
  get currentTrackName() {
    return this.#currentTrack?.name ?? null;
  }

  // ── Scheduling internals ──────────────────────────────────────

  /**
   * Schedule an entire track (melody + bass + harmony + drums)
   * and set up looping if required.
   */
  #startTrack(trackDef, name, _fadeInDuration) {
    const ctx = this.#audio.ctx;
    const beatDuration = 60 / trackDef.bpm;
    const startTime = ctx.currentTime + 0.05;

    // Schedule melody
    let melodyEnd = startTime;
    if (trackDef.melody) {
      melodyEnd = this.#scheduleVoice(
        trackDef.melody,
        trackDef.waveforms?.melody || 'square',
        startTime,
        beatDuration
      );
    }

    // Schedule bass
    if (trackDef.bass) {
      this.#scheduleVoice(
        trackDef.bass,
        trackDef.waveforms?.bass || 'triangle',
        startTime,
        beatDuration
      );
    }

    // Schedule harmony
    if (trackDef.harmony) {
      this.#scheduleVoice(
        trackDef.harmony,
        trackDef.waveforms?.harmony || 'sine',
        startTime,
        beatDuration
      );
    }

    // Schedule drums (loop pattern to fill melody duration)
    if (trackDef.drums) {
      const barDuration = 4 * beatDuration; // 4/4 time
      let drumTime = startTime;
      while (drumTime < melodyEnd) {
        this.#scheduleDrumBar(trackDef.drums, drumTime, beatDuration);
        drumTime += barDuration;
      }
    }

    // Looping: re-trigger before current playback ends
    let loopTimer = null;
    if (trackDef.loop) {
      const trackDuration = melodyEnd - startTime;
      const scheduleAhead = Math.max(trackDuration - 0.5, 0.5);

      loopTimer = setTimeout(() => {
        if (this.#currentTrack?.name === name && this.#isPlaying) {
          this.#currentTrack = this.#startTrack(trackDef, name, 0);
        }
      }, scheduleAhead * 1000);
    }

    return { name, loopTimer };
  }

  /**
   * Schedule a voice (melody, bass, harmony) as a series of
   * oscillator nodes with ADSR-like envelopes.
   * @returns {number} End time of the last note
   */
  #scheduleVoice(notes, waveform, startTime, beatDuration) {
    const ctx = this.#audio.ctx;
    let t = startTime;

    for (const { freq, dur, vel } of notes) {
      const noteDuration = dur * beatDuration;

      if (freq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = waveform;
        osc.frequency.setValueAtTime(freq, t);

        // ADSR-like: 10 ms attack, sustain, 30 ms release
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(vel, t + 0.01);
        gain.gain.setValueAtTime(vel, t + noteDuration - 0.03);
        gain.gain.linearRampToValueAtTime(0, t + noteDuration);

        osc.connect(gain);
        gain.connect(this.#audio.musicBus);

        osc.start(t);
        osc.stop(t + noteDuration);
      }

      t += noteDuration;
    }

    return t;
  }

  // ── Procedural drum synthesis ─────────────────────────────────

  /** Kick drum: sine sweep 150→50 Hz */
  #playKick(when, vel = 0.3) {
    const ctx = this.#audio.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(50, when + 0.1);

    gain.gain.setValueAtTime(vel, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.15);

    osc.connect(gain);
    gain.connect(this.#audio.musicBus);
    osc.start(when);
    osc.stop(when + 0.15);
  }

  /** Snare: noise burst + mid-range sine body */
  #playSnare(when, vel = 0.25) {
    const ctx = this.#audio.ctx;
    const duration = 0.12;

    // Noise component
    const noiseLen = Math.ceil(ctx.sampleRate * duration);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuf;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 1000;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(vel * 0.8, when);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, when + duration);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.#audio.musicBus);
    noiseSource.start(when);
    noiseSource.stop(when + duration);

    // Sine body
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(250, when);
    osc.frequency.exponentialRampToValueAtTime(100, when + 0.05);
    oscGain.gain.setValueAtTime(vel, when);
    oscGain.gain.exponentialRampToValueAtTime(0.001, when + 0.08);
    osc.connect(oscGain);
    oscGain.connect(this.#audio.musicBus);
    osc.start(when);
    osc.stop(when + 0.08);
  }

  /** Hi-hat: filtered noise, very short */
  #playHiHat(when, vel = 0.15) {
    const ctx = this.#audio.ctx;
    const duration = 0.05;
    const noiseLen = Math.ceil(ctx.sampleRate * duration);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vel, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.#audio.musicBus);
    source.start(when);
    source.stop(when + duration);
  }

  /** Schedule one bar of drums. */
  #scheduleDrumBar(pattern, barStartTime, beatDuration) {
    for (const { type, beat, vel } of pattern) {
      const when = barStartTime + beat * beatDuration;
      switch (type) {
        case 'kick':
          this.#playKick(when, vel);
          break;
        case 'snare':
          this.#playSnare(when, vel);
          break;
        case 'hihat':
          this.#playHiHat(when, vel);
          break;
      }
    }
  }

  // ── Cross-fade ────────────────────────────────────────────────

  #fadeOut(track, duration) {
    if (track.loopTimer) clearTimeout(track.loopTimer);

    const bus = this.#audio.musicBus;
    if (!bus) return;
    const now = this.#audio.ctx.currentTime;
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(0, now + duration);

    // Restore music bus gain after fade for the incoming track
    setTimeout(() => {
      if (this.#audio.ctx) {
        bus.gain.setValueAtTime(0.4, this.#audio.ctx.currentTime);
      }
    }, duration * 1000 + 50);
  }
}

// ════════════════════════════════════════════════════════════════
// Track Definitions
// ════════════════════════════════════════════════════════════════

/**
 * Song 1: Menu Theme — "Kraken's Cove"
 * Mood: Playful, inviting, slightly mysterious. 110 BPM, C major.
 */
const TRACK_MENU = {
  bpm: 110,
  key: 'C',
  loop: true,
  waveforms: { melody: 'square', bass: 'triangle', harmony: 'sine' },

  melody: [
    // Bar 1-2: Main hook (call)
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.A4, dur: 1.0, vel: 0.4 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.E4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.D4, dur: 1.0, vel: 0.35 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.C4, dur: 0.5, vel: 0.3 },

    // Bar 3-4: Response
    { freq: NOTE.D4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.4 },
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.D4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.C4, dur: 1.5, vel: 0.4 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },

    // Bar 5-6: Variation (call, higher)
    { freq: NOTE.G4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.4 },
    { freq: NOTE.C5, dur: 1.0, vel: 0.45 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.E4, dur: 1.0, vel: 0.35 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },

    // Bar 7-8: Resolution
    { freq: NOTE.D4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.D4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.C4, dur: 1.5, vel: 0.4 },
    { freq: NOTE.REST, dur: 1.0, vel: 0 },
    { freq: NOTE.C4, dur: 0.5, vel: 0.25 }, // pickup into repeat
  ],

  bass: [
    { freq: NOTE.C3, dur: 2, vel: 0.25 },
    { freq: NOTE.G3, dur: 2, vel: 0.2 },
    { freq: NOTE.A3, dur: 2, vel: 0.2 },
    { freq: NOTE.G3, dur: 2, vel: 0.2 },
    { freq: NOTE.C3, dur: 2, vel: 0.25 },
    { freq: NOTE.E3, dur: 2, vel: 0.2 },
    { freq: NOTE.F3, dur: 2, vel: 0.2 },
    { freq: NOTE.G3, dur: 1, vel: 0.2 },
    { freq: NOTE.C3, dur: 3, vel: 0.25 },
  ],
};

/**
 * Song 2: Gameplay Theme — "Tentacle Tango"
 * Mood: Upbeat, rhythmic, builds tension. 130 BPM, A minor.
 */
const TRACK_GAMEPLAY = {
  bpm: 130,
  key: 'Am',
  loop: true,
  waveforms: { melody: 'square', bass: 'sawtooth', harmony: 'triangle' },

  melody: [
    // Bar 1-2: Rhythmic hook
    { freq: NOTE.A4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.REST, dur: 0.25, vel: 0 },
    { freq: NOTE.C5, dur: 0.25, vel: 0.35 },
    { freq: NOTE.B4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.A4, dur: 0.75, vel: 0.35 },
    { freq: NOTE.REST, dur: 0.25, vel: 0 },

    // Bar 3-4: Tension builder
    { freq: NOTE.E4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.F4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.F4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.E4, dur: 1.0, vel: 0.35 },

    // Bar 5-6: Hook repeat with variation
    { freq: NOTE.A4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.REST, dur: 0.25, vel: 0 },
    { freq: NOTE.C5, dur: 0.25, vel: 0.35 },
    { freq: NOTE.D5, dur: 0.5, vel: 0.4 },
    { freq: NOTE.C5, dur: 0.5, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.G4, dur: 0.75, vel: 0.3 },
    { freq: NOTE.REST, dur: 0.25, vel: 0 },

    // Bar 7-8: Resolution to minor
    { freq: NOTE.F4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.E4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.D4, dur: 0.5, vel: 0.3 },
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.A3, dur: 2.0, vel: 0.3 },
  ],

  bass: [
    { freq: NOTE.A3, dur: 1, vel: 0.25 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.A3, dur: 0.5, vel: 0.2 },
    { freq: NOTE.E3, dur: 1, vel: 0.2 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.E3, dur: 0.5, vel: 0.2 },
    { freq: NOTE.F3, dur: 1, vel: 0.2 },
    { freq: NOTE.G3, dur: 1, vel: 0.2 },
    { freq: NOTE.A3, dur: 1, vel: 0.25 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.A3, dur: 0.5, vel: 0.2 },
    { freq: NOTE.D3, dur: 1, vel: 0.2 },
    { freq: NOTE.E3, dur: 1, vel: 0.2 },
    { freq: NOTE.A3, dur: 2, vel: 0.25 },
  ],

  drums: [
    { type: 'kick', beat: 0, vel: 0.3 },
    { type: 'hihat', beat: 0.5, vel: 0.15 },
    { type: 'kick', beat: 1, vel: 0.25 },
    { type: 'hihat', beat: 1.5, vel: 0.15 },
    { type: 'snare', beat: 2, vel: 0.25 },
    { type: 'hihat', beat: 2.5, vel: 0.15 },
    { type: 'kick', beat: 3, vel: 0.25 },
    { type: 'hihat', beat: 3.5, vel: 0.15 },
  ],
};

/**
 * Song 3: Level Complete — "Victory Splash"
 * Mood: Triumphant, celebratory, short (no loop).
 */
const TRACK_LEVEL_COMPLETE = {
  bpm: 140,
  key: 'C',
  loop: false,
  waveforms: { melody: 'square', bass: 'triangle', harmony: 'sine' },

  melody: [
    { freq: NOTE.C4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.E4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.25, vel: 0.4 },
    { freq: NOTE.C5, dur: 0.5, vel: 0.45 },
    { freq: NOTE.REST, dur: 0.25, vel: 0 },
    { freq: NOTE.E5, dur: 0.25, vel: 0.4 },
    { freq: NOTE.G5, dur: 0.75, vel: 0.5 },
    { freq: NOTE.REST, dur: 0.25, vel: 0 },

    // Celebratory trill
    { freq: NOTE.A5, dur: 0.25, vel: 0.4 },
    { freq: NOTE.G5, dur: 0.25, vel: 0.4 },
    { freq: NOTE.A5, dur: 0.25, vel: 0.4 },
    { freq: NOTE.G5, dur: 0.25, vel: 0.35 },

    // Final resolution
    { freq: NOTE.C5, dur: 2.0, vel: 0.5 },
  ],

  bass: [
    { freq: NOTE.C3, dur: 1, vel: 0.25 },
    { freq: NOTE.E3, dur: 0.5, vel: 0.2 },
    { freq: NOTE.G3, dur: 0.5, vel: 0.2 },
    { freq: NOTE.C3, dur: 3, vel: 0.3 },
  ],

  harmony: [
    { freq: NOTE.E4, dur: 1, vel: 0.2 },
    { freq: NOTE.G4, dur: 1, vel: 0.2 },
    { freq: NOTE.E5, dur: 3, vel: 0.25 },
  ],
};

/**
 * Song 4: Game Over — "Deep Blue"
 * Mood: Gentle, reflective, not punishing. 80 BPM, A minor.
 */
const TRACK_GAME_OVER = {
  bpm: 80,
  key: 'Am',
  loop: false,
  waveforms: { melody: 'sine', bass: 'triangle' },

  melody: [
    { freq: NOTE.E4, dur: 1.5, vel: 0.3 },
    { freq: NOTE.D4, dur: 0.5, vel: 0.25 },
    { freq: NOTE.C4, dur: 2.0, vel: 0.3 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.B3, dur: 0.5, vel: 0.2 },
    { freq: NOTE.C4, dur: 1.0, vel: 0.25 },
    { freq: NOTE.D4, dur: 1.0, vel: 0.25 },
    { freq: NOTE.E4, dur: 1.5, vel: 0.3 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.A3, dur: 3.0, vel: 0.25 },
  ],

  bass: [
    { freq: NOTE.A3, dur: 4, vel: 0.2 },
    { freq: NOTE.E3, dur: 2, vel: 0.15 },
    { freq: NOTE.F3, dur: 2, vel: 0.15 },
    { freq: NOTE.A3, dur: 4, vel: 0.2 },
  ],
};

/**
 * Song 5: Boss / Late Game — "Kraken Unleashed"
 * Mood: Intense, driving, faster. For levels 5+. 150 BPM, A minor.
 */
const TRACK_BOSS = {
  bpm: 150,
  key: 'Am',
  loop: true,
  waveforms: { melody: 'sawtooth', bass: 'square', harmony: 'triangle' },

  melody: [
    { freq: NOTE.A4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.C5, dur: 0.5, vel: 0.4 },
    { freq: NOTE.B4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },

    { freq: NOTE.E4, dur: 0.25, vel: 0.3 },
    { freq: NOTE.F4, dur: 0.25, vel: 0.3 },
    { freq: NOTE.G4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.B4, dur: 0.5, vel: 0.4 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },

    // Descending intensity
    { freq: NOTE.G4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.F4, dur: 0.25, vel: 0.3 },
    { freq: NOTE.E4, dur: 0.25, vel: 0.3 },
    { freq: NOTE.D4, dur: 0.25, vel: 0.3 },
    { freq: NOTE.E4, dur: 1.0, vel: 0.4 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.35 },
  ],

  bass: [
    { freq: NOTE.A3, dur: 0.5, vel: 0.3 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.A3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.G3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.F3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.F3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.E3, dur: 0.5, vel: 0.3 },
    { freq: NOTE.A3, dur: 0.5, vel: 0.3 },
    { freq: NOTE.REST, dur: 0.5, vel: 0 },
    { freq: NOTE.A3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.D3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.E3, dur: 1, vel: 0.3 },
    { freq: NOTE.A3, dur: 1, vel: 0.3 },
  ],

  drums: [
    { type: 'kick', beat: 0, vel: 0.35 },
    { type: 'hihat', beat: 0.25, vel: 0.15 },
    { type: 'hihat', beat: 0.5, vel: 0.2 },
    { type: 'hihat', beat: 0.75, vel: 0.15 },
    { type: 'snare', beat: 1, vel: 0.3 },
    { type: 'hihat', beat: 1.25, vel: 0.15 },
    { type: 'hihat', beat: 1.5, vel: 0.2 },
    { type: 'kick', beat: 1.75, vel: 0.3 },
    { type: 'kick', beat: 2, vel: 0.35 },
    { type: 'hihat', beat: 2.5, vel: 0.2 },
    { type: 'snare', beat: 3, vel: 0.3 },
    { type: 'hihat', beat: 3.5, vel: 0.2 },
  ],
};
