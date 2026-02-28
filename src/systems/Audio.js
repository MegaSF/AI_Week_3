import { LS_KEYS, SFX_KEYS } from '../utils/constants.js';
import { save, load } from '../utils/helpers.js';

/**
 * Audio system for Kraken Memory-Smash.
 *
 * ALL sounds are generated procedurally via the Web Audio API.
 * No .wav files are loaded — every SFX is synthesised at runtime
 * using oscillators, noise buffers, and gain envelopes.
 *
 * Audio graph:
 *   OscillatorNodes / BufferSourceNodes
 *     ├── sfxGain  (1.0)  ──┐
 *     └── musicGain (0.4) ──┼── masterGain (0.7) ── destination
 */
export class Audio {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {GainNode | null} */
    this.masterGain = null;
    /** @type {GainNode | null} — SFX bus */
    this.sfxGain = null;
    /** @type {GainNode | null} — Music bus */
    this.musicGain = null;

    this._muted = false;
    this._volume = 0.7;
    this._prevVolume = 0.7;
    this._initialized = false;
  }

  // ── Lifecycle ─────────────────────────────────────────────────

  init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    // Master gain → destination
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.7;
    this.masterGain.connect(this.ctx.destination);

    // SFX bus (full volume relative to master)
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 1.0;
    this.sfxGain.connect(this.masterGain);

    // Music bus (quieter so SFX cut through)
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.4;
    this.musicGain.connect(this.masterGain);

    // Restore persisted preferences
    const prefs = load(LS_KEYS.audioPrefs, null);
    if (prefs) {
      if (typeof prefs.volume === 'number') {
        this._volume = Math.max(0, Math.min(1, prefs.volume));
      }
      if (typeof prefs.muted === 'boolean') {
        this._muted = prefs.muted;
      }
    }
    this._prevVolume = this._volume;
    this.masterGain.gain.value = this._muted ? 0 : this._volume;

    this.#unlockMobile();
    this._initialized = true;
  }

  /** Convenience getters used by MusicEngine */
  get musicBus() {
    return this.musicGain;
  }
  get sfxBus() {
    return this.sfxGain;
  }
  get isReady() {
    return this.ctx?.state === 'running';
  }
  get currentTime() {
    return this.ctx?.currentTime ?? 0;
  }

  // ── Mobile unlock ─────────────────────────────────────────────

  #unlockMobile() {
    const resume = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    };
    document.addEventListener('pointerdown', resume, { once: true });
    document.addEventListener('touchstart', resume, { once: true });
    document.addEventListener('keydown', resume, { once: true });
  }

  // ── Unified play() interface ──────────────────────────────────

  /**
   * Play a named sound effect. This is the primary method game
   * code should call — maps SFX_KEYS to procedural methods.
   * @param {string} soundName — one of the SFX_KEYS values
   */
  play(soundName) {
    if (!this.ctx || this.ctx.state === 'closed') return;

    switch (soundName) {
      case SFX_KEYS.SPLASH:
        this.playSplash();
        break;
      case SFX_KEYS.SLAM:
        this.playSlam();
        break;
      case SFX_KEYS.CRACK:
        this.playCrack();
        break;
      case SFX_KEYS.CHIME:
        this.playChime();
        break;
      case SFX_KEYS.BUZZER:
        this.playBuzzer();
        break;
      case SFX_KEYS.CLICK:
        this.playClick();
        break;
      case SFX_KEYS.FANFARE:
        this.playFanfare();
        break;
      case SFX_KEYS.PIP:
        this.playPip();
        break;
      default:
        console.warn(`Unknown SFX: ${soundName}`);
    }
  }

  // ── Procedural SFX — all 8 sounds ────────────────────────────

  /**
   * 1. Splash — Kraken appears / level start.
   * White-noise burst (bandpass 200-600 Hz, 0.4 s) + sine sweep
   * 300→100 Hz for a watery splash feel. Relative volume: 60%.
   */
  playSplash() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Noise component — bandpass filtered for "water" texture
    const noiseBuf = this.#createNoiseBuffer(0.4);
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 400;
    bp.Q.value = 0.8;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    noiseSrc.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.45);

    // Sine sweep 300→100 Hz — adds "body"
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.35);
    oscGain.gain.setValueAtTime(0.25, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  /**
   * 2. Tentacle Slam — Kraken smash animation.
   * Sine sweep 80→40 Hz + white-noise burst through bandpass
   * (100-300 Hz), 0.3 s. Relative volume: 85%.
   */
  playSlam() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Low-frequency sweep
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
    oscGain.gain.setValueAtTime(0.5, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.35);

    // White-noise burst through bandpass
    const noiseBuf = this.#createNoiseBuffer(0.15);
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 200;
    bandpass.Q.value = 1.0;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    noiseSrc.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.2);
  }

  /**
   * 3. Wood Crack — house takes damage.
   * Short noise burst (bandpass 1000-4000 Hz, 0.05 s) + sine pop
   * at 150 Hz (0.02 s) for a snappy crack. Relative volume: 85%.
   */
  playCrack() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Sharp noise burst — the "crack" texture
    const noiseBuf = this.#createNoiseBuffer(0.08);
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2500;
    bp.Q.value = 1.2;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.55, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    noiseSrc.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.1);

    // Low sine pop — adds "weight"
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 150;
    oscGain.gain.setValueAtTime(0.4, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * 4. Success Chime — correct answer.
   * Sine C5 (523 Hz) → E5 (659 Hz) sweep, 0.3 s, bright/rising.
   * Relative volume: 100%.
   */
  playChime() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523, now);
    osc.frequency.linearRampToValueAtTime(659, now + 0.15);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  /**
   * 5. Error Buzzer — wrong answer.
   * Square wave 200 Hz, 0.4 s, quick gain decay.
   * Relative volume: 100%.
   */
  playBuzzer() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(200, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  /**
   * 6. UI Click — button press / menu interaction.
   * Sine 1000 Hz, 0.05 s, sharp decay. Relative volume: 50%.
   */
  playClick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * 7. Level Fanfare — level complete.
   * Rising arpeggio C5→E5→G5 (523, 659, 784 Hz), 0.6 s total.
   * Relative volume: 100%.
   */
  playFanfare() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [
      { freq: 523, delay: 0, dur: 0.2, vol: 0.4 }, // C5
      { freq: 659, delay: 0.15, dur: 0.2, vol: 0.4 }, // E5
      { freq: 784, delay: 0.3, dur: 0.3, vol: 0.5 }, // G5
    ];

    for (const { freq, delay, dur, vol } of notes) {
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
  }

  /**
   * 8. Show Pip — each house highlight in Show Phase.
   * Sine 800 Hz, 0.1 s, gain 0.2→0. Relative volume: 60%.
   */
  playPip() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // ── Volume controls ───────────────────────────────────────────

  /** Set master volume (0.0–1.0) and persist. */
  setVolume(v) {
    this._volume = Math.max(0, Math.min(1, v));
    this._prevVolume = this._volume;
    if (this.masterGain && !this._muted) {
      this.masterGain.gain.value = this._volume;
    }
    this.#savePrefs();
  }

  /** Mute all audio. */
  mute() {
    this._muted = true;
    if (this.masterGain) {
      this.masterGain.gain.value = 0;
    }
    this.#savePrefs();
  }

  /** Unmute, restoring previous volume. */
  unmute() {
    this._muted = false;
    if (this.masterGain) {
      this.masterGain.gain.value = this._prevVolume || 0.7;
    }
    this.#savePrefs();
  }

  /** Toggle mute on/off. */
  toggleMute() {
    if (this._muted) {
      this.unmute();
    } else {
      this.mute();
    }
  }

  isMuted() {
    return this._muted;
  }

  getVolume() {
    return this._volume;
  }

  // ── Private helpers ───────────────────────────────────────────

  /** Create an AudioBuffer of white noise (random samples). */
  #createNoiseBuffer(duration) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.ceil(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /** Persist volume + muted state to localStorage. */
  #savePrefs() {
    save(LS_KEYS.audioPrefs, {
      volume: this._volume,
      muted: this._muted,
    });
  }
}
