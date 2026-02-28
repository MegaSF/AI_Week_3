---
connects_to:
  - ../plans/architecture.md
  - sound-design.md
  - sound-design-implementation.md
purpose: "Define music composition, procedural melody generation, multi-song support, dynamic music switching, and JS Web Audio API music patterns for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Music Design Knowledge

## Summary

This file defines the **music system** for Kraken Memory-Smash — catchy procedural melodies, multiple song support, dynamic transitions between tracks, and full song structure using the Web Audio API. The existing `sound-design.md` declared music as "None (MVP)" and a "Nice-to-Have." This file promotes music to a first-class feature with a **procedural composition engine** that generates multiple tracks entirely in JavaScript — zero audio files required for music.

Music Goals:
1. **Catchy melodies** that stick in the player's head after one session.
2. **Multiple songs** — at least one per game state (menu, gameplay, level complete, game over).
3. **Dynamic switching** — music cross-fades smoothly between scenes.
4. **Procedural** — all music generated via Web Audio API oscillators and scheduling.
5. **Non-intrusive** — music supports gameplay without competing with SFX.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §9 Audio Design | Extends the audio module with a full music engine alongside SFX |
| §5 Game Architecture | Music tracks mapped to scenes, driven by SceneManager transitions |
| §2 User Experience | Music reinforces emotional tone per game state |
| §13 Milestones — Nice-to-Haves | Promotes "Ambient ocean music loop" to a full multi-track system |

---

## Guidelines

### Music System Architecture

The music system sits alongside the SFX system on the `musicBus` gain node (see `sound-design-implementation.md`).

```
AudioContext
  └── masterGain
        ├── sfxGain    ← SFX (sound-design-implementation.md)
        └── musicGain  ← Music (this file)
              ├── Track A (currently playing)
              └── Track B (cross-fading in)
```

#### MusicEngine Module

```js
// src/systems/MusicEngine.js
export class MusicEngine {
  #audio = null;         // reference to Audio system
  #currentTrack = null;  // { name, nodes[], gainNode, loopTimer }
  #nextTrack = null;
  #bpm = 120;
  #isPlaying = false;
  #tracks = new Map();   // name → track definition

  constructor(audioSystem) {
    this.#audio = audioSystem;
  }

  /** Register all track definitions */
  init() {
    this.#tracks.set('menu',          TRACK_MENU);
    this.#tracks.set('gameplay',      TRACK_GAMEPLAY);
    this.#tracks.set('levelComplete', TRACK_LEVEL_COMPLETE);
    this.#tracks.set('gameOver',      TRACK_GAME_OVER);
    this.#tracks.set('boss',          TRACK_BOSS);
  }

  /** Start or switch to a named track */
  play(trackName, { fadeIn = 0.5, fadeOut = 0.5 } = {}) {
    if (!this.#audio.isReady) return;
    if (this.#currentTrack?.name === trackName) return; // already playing

    const trackDef = this.#tracks.get(trackName);
    if (!trackDef) { console.warn(`Unknown track: ${trackName}`); return; }

    // Cross-fade: fade out current, fade in new
    if (this.#currentTrack) {
      this.#fadeOut(this.#currentTrack, fadeOut);
    }

    const newTrack = this.#startTrack(trackDef, trackName, fadeIn);
    this.#currentTrack = newTrack;
    this.#isPlaying = true;
  }

  /** Stop all music */
  stop(fadeOut = 0.5) {
    if (this.#currentTrack) {
      this.#fadeOut(this.#currentTrack, fadeOut);
      this.#currentTrack = null;
    }
    this.#isPlaying = false;
  }

  /** Pause music (keeps position for resume) */
  pause() { this.#audio.musicBus.gain.value = 0; }

  /** Resume music */
  resume() { this.#audio.musicBus.gain.value = 0.4; }

  get isPlaying() { return this.#isPlaying; }
  get currentTrackName() { return this.#currentTrack?.name ?? null; }
}
```

### Musical Theory for Catchy Melodies

#### Key & Scale

All tracks in Kraken Memory-Smash use **C major** (or its relative **A minor**) for simplicity and a bright, playful tone.

```
C Major Scale:  C4  D4  E4  F4  G4  A4  B4  C5
Frequencies:    261 294 330 349 392 440 494 523

A Minor Scale:  A3  B3  C4  D4  E4  F4  G4  A4
Frequencies:    220 247 261 294 330 349 392 440
```

#### Melody Construction Rules

1. **Stepwise motion** — Move mostly by steps (C→D, D→E) with occasional leaps (C→G) for interest.
2. **Repetition** — Repeat the core 4-bar phrase with small variations to create earworm hooks.
3. **Resolution** — Phrases should end on the root (C) or fifth (G) for a sense of completion.
4. **Rhythm variety** — Mix quarter notes, eighth notes, and rests. Avoid monotonous even rhythms.
5. **Call and response** — First 2 bars "ask," last 2 bars "answer."

#### Note Duration at 120 BPM

```
BPM = 120 → 1 beat = 500 ms

Whole note:     2000 ms (4 beats)
Half note:      1000 ms (2 beats)
Quarter note:   500 ms  (1 beat)
Eighth note:    250 ms  (½ beat)
Sixteenth note: 125 ms  (¼ beat)
Dotted quarter: 750 ms  (1.5 beats)
```

### Note Frequency Reference Table

```js
// src/systems/MusicNotes.js
export const NOTE = {
  // Octave 3
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61,
  G3: 196.00, A3: 220.00, B3: 246.94,
  // Octave 4 (middle)
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
  G4: 392.00, A4: 440.00, B4: 493.88,
  // Octave 5
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46,
  G5: 783.99, A5: 880.00, B5: 987.77,
  // Rest (silence)
  REST: 0,
};

// Helper: convert note name string to frequency
export function noteToFreq(noteName) {
  return NOTE[noteName] || 0;
}
```

### Track Definitions

Each track is a JavaScript object defining melody, bass, rhythm, tempo, and loop behaviour.

#### Track Data Structure

```js
/**
 * @typedef {Object} TrackDefinition
 * @property {number} bpm - Beats per minute
 * @property {string} key - Musical key (e.g., 'C', 'Am')
 * @property {boolean} loop - Whether the track loops
 * @property {NoteEvent[]} melody - Lead melody voice
 * @property {NoteEvent[]} bass - Bass line voice
 * @property {NoteEvent[]} harmony - Harmony/chord voice (optional)
 * @property {DrumEvent[]} drums - Percussion pattern (optional)
 */

/**
 * @typedef {Object} NoteEvent
 * @property {number} freq - Frequency in Hz (0 = rest)
 * @property {number} dur - Duration in beats (1 = quarter note)
 * @property {number} vel - Velocity/volume 0.0–1.0
 */
```

---

### Song 1: Menu Theme — "Kraken's Cove"

Mood: **Playful, inviting, slightly mysterious.** Think pirate tavern meets puzzle game.

```js
const TRACK_MENU = {
  bpm: 110,
  key: 'C',
  loop: true,
  waveforms: { melody: 'square', bass: 'triangle', harmony: 'sine' },

  // 8-bar melody, repeats
  melody: [
    // Bar 1-2: Main hook (call)
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.A4, dur: 1.0, vel: 0.4  },
    { freq: NOTE.G4, dur: 0.5, vel: 0.3  },
    { freq: NOTE.E4, dur: 0.5, vel: 0.3  },
    { freq: NOTE.D4, dur: 1.0, vel: 0.35 },
    { freq: NOTE.REST, dur: 0.5, vel: 0   },
    { freq: NOTE.C4, dur: 0.5, vel: 0.3  },

    // Bar 3-4: Response
    { freq: NOTE.D4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.4  },
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.D4, dur: 0.5, vel: 0.3  },
    { freq: NOTE.C4, dur: 1.5, vel: 0.4  },
    { freq: NOTE.REST, dur: 0.5, vel: 0   },

    // Bar 5-6: Variation (call, higher)
    { freq: NOTE.G4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.4  },
    { freq: NOTE.C5, dur: 1.0, vel: 0.45 },
    { freq: NOTE.A4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5, vel: 0.3  },
    { freq: NOTE.E4, dur: 1.0, vel: 0.35 },
    { freq: NOTE.REST, dur: 0.5, vel: 0   },

    // Bar 7-8: Resolution
    { freq: NOTE.D4, dur: 0.5, vel: 0.3  },
    { freq: NOTE.E4, dur: 0.5, vel: 0.35 },
    { freq: NOTE.D4, dur: 0.5, vel: 0.3  },
    { freq: NOTE.C4, dur: 1.5, vel: 0.4  },
    { freq: NOTE.REST, dur: 1.0, vel: 0   },
    { freq: NOTE.C4, dur: 0.5, vel: 0.25 }, // pickup into repeat
  ],

  // Bass line: root notes, half-note rhythm
  bass: [
    { freq: NOTE.C3, dur: 2, vel: 0.25 },
    { freq: NOTE.G3, dur: 2, vel: 0.2  },
    { freq: NOTE.A3, dur: 2, vel: 0.2  },
    { freq: NOTE.G3, dur: 2, vel: 0.2  },
    { freq: NOTE.C3, dur: 2, vel: 0.25 },
    { freq: NOTE.E3, dur: 2, vel: 0.2  },
    { freq: NOTE.F3, dur: 2, vel: 0.2  },
    { freq: NOTE.G3, dur: 1, vel: 0.2  },
    { freq: NOTE.C3, dur: 3, vel: 0.25 },
  ],
};
```

---

### Song 2: Gameplay Theme — "Tentacle Tango"

Mood: **Upbeat, rhythmic, builds tension.** Keeps the player focused without being distracting.

```js
const TRACK_GAMEPLAY = {
  bpm: 130,
  key: 'Am',
  loop: true,
  waveforms: { melody: 'square', bass: 'sawtooth', harmony: 'triangle' },

  melody: [
    // Bar 1-2: Rhythmic hook
    { freq: NOTE.A4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.REST, dur: 0.25, vel: 0   },
    { freq: NOTE.C5, dur: 0.25, vel: 0.35 },
    { freq: NOTE.B4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.A4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.G4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.A4, dur: 0.75, vel: 0.35 },
    { freq: NOTE.REST, dur: 0.25, vel: 0   },

    // Bar 3-4: Tension builder
    { freq: NOTE.E4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.F4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.G4, dur: 0.5,  vel: 0.35 },
    { freq: NOTE.A4, dur: 0.5,  vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.F4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.E4, dur: 1.0,  vel: 0.35 },

    // Bar 5-6: Hook repeat with variation
    { freq: NOTE.A4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.REST, dur: 0.25, vel: 0   },
    { freq: NOTE.C5, dur: 0.25, vel: 0.35 },
    { freq: NOTE.D5, dur: 0.5,  vel: 0.4  },
    { freq: NOTE.C5, dur: 0.5,  vel: 0.35 },
    { freq: NOTE.A4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.G4, dur: 0.75, vel: 0.3  },
    { freq: NOTE.REST, dur: 0.25, vel: 0   },

    // Bar 7-8: Resolution to minor
    { freq: NOTE.F4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.E4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.D4, dur: 0.5,  vel: 0.3  },
    { freq: NOTE.E4, dur: 0.5,  vel: 0.35 },
    { freq: NOTE.A3, dur: 2.0,  vel: 0.3  },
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

  // Simple percussion: kick and hi-hat pattern
  drums: [
    { type: 'kick',  beat: 0,    vel: 0.3 },
    { type: 'hihat', beat: 0.5,  vel: 0.15 },
    { type: 'kick',  beat: 1,    vel: 0.25 },
    { type: 'hihat', beat: 1.5,  vel: 0.15 },
    { type: 'snare', beat: 2,    vel: 0.25 },
    { type: 'hihat', beat: 2.5,  vel: 0.15 },
    { type: 'kick',  beat: 3,    vel: 0.25 },
    { type: 'hihat', beat: 3.5,  vel: 0.15 },
  ],
};
```

---

### Song 3: Level Complete Jingle — "Victory Splash"

Mood: **Triumphant, celebratory, short.** Plays once (no loop), then silence or return to menu theme.

```js
const TRACK_LEVEL_COMPLETE = {
  bpm: 140,
  key: 'C',
  loop: false,
  waveforms: { melody: 'square', bass: 'triangle', harmony: 'sine' },

  melody: [
    // Quick ascending fanfare
    { freq: NOTE.C4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.E4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.25, vel: 0.4  },
    { freq: NOTE.C5, dur: 0.5,  vel: 0.45 },
    { freq: NOTE.REST, dur: 0.25, vel: 0   },
    { freq: NOTE.E5, dur: 0.25, vel: 0.4  },
    { freq: NOTE.G5, dur: 0.75, vel: 0.5  },
    { freq: NOTE.REST, dur: 0.25, vel: 0   },

    // Celebratory trill
    { freq: NOTE.A5, dur: 0.25, vel: 0.4  },
    { freq: NOTE.G5, dur: 0.25, vel: 0.4  },
    { freq: NOTE.A5, dur: 0.25, vel: 0.4  },
    { freq: NOTE.G5, dur: 0.25, vel: 0.35 },

    // Final resolution — big chord hold
    { freq: NOTE.C5, dur: 2.0,  vel: 0.5  },
  ],

  bass: [
    { freq: NOTE.C3, dur: 1,   vel: 0.25 },
    { freq: NOTE.E3, dur: 0.5, vel: 0.2  },
    { freq: NOTE.G3, dur: 0.5, vel: 0.2  },
    { freq: NOTE.C3, dur: 3,   vel: 0.3  },
  ],

  harmony: [
    { freq: NOTE.E4, dur: 1,   vel: 0.2  },
    { freq: NOTE.G4, dur: 1,   vel: 0.2  },
    { freq: NOTE.E5, dur: 3,   vel: 0.25 },
  ],
};
```

---

### Song 4: Game Over Theme — "Deep Blue"

Mood: **Gentle, slightly melancholic, reflective.** The Kraken is tired — not punishing.

```js
const TRACK_GAME_OVER = {
  bpm: 80,
  key: 'Am',
  loop: false,
  waveforms: { melody: 'sine', bass: 'triangle' },

  melody: [
    { freq: NOTE.E4, dur: 1.5, vel: 0.3  },
    { freq: NOTE.D4, dur: 0.5, vel: 0.25 },
    { freq: NOTE.C4, dur: 2.0, vel: 0.3  },
    { freq: NOTE.REST, dur: 0.5, vel: 0   },
    { freq: NOTE.B3, dur: 0.5, vel: 0.2  },
    { freq: NOTE.C4, dur: 1.0, vel: 0.25 },
    { freq: NOTE.D4, dur: 1.0, vel: 0.25 },
    { freq: NOTE.E4, dur: 1.5, vel: 0.3  },
    { freq: NOTE.REST, dur: 0.5, vel: 0   },
    { freq: NOTE.A3, dur: 3.0, vel: 0.25 },
  ],

  bass: [
    { freq: NOTE.A3, dur: 4,   vel: 0.2  },
    { freq: NOTE.E3, dur: 2,   vel: 0.15 },
    { freq: NOTE.F3, dur: 2,   vel: 0.15 },
    { freq: NOTE.A3, dur: 4,   vel: 0.2  },
  ],
};
```

---

### Song 5: Boss / Late Game — "Kraken Unleashed"

Mood: **Intense, driving, faster.** For levels 5+ when difficulty is at max.

```js
const TRACK_BOSS = {
  bpm: 150,
  key: 'Am',
  loop: true,
  waveforms: { melody: 'sawtooth', bass: 'square', harmony: 'triangle' },

  melody: [
    // Aggressive minor riff
    { freq: NOTE.A4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.C5, dur: 0.5,  vel: 0.4  },
    { freq: NOTE.B4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.G4, dur: 0.5,  vel: 0.35 },
    { freq: NOTE.REST, dur: 0.5, vel: 0    },

    { freq: NOTE.E4, dur: 0.25, vel: 0.3  },
    { freq: NOTE.F4, dur: 0.25, vel: 0.3  },
    { freq: NOTE.G4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.A4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.B4, dur: 0.5,  vel: 0.4  },
    { freq: NOTE.A4, dur: 0.5,  vel: 0.35 },
    { freq: NOTE.REST, dur: 0.5, vel: 0    },

    // Descending intensity
    { freq: NOTE.G4, dur: 0.25, vel: 0.35 },
    { freq: NOTE.F4, dur: 0.25, vel: 0.3  },
    { freq: NOTE.E4, dur: 0.25, vel: 0.3  },
    { freq: NOTE.D4, dur: 0.25, vel: 0.3  },
    { freq: NOTE.E4, dur: 1.0,  vel: 0.4  },
    { freq: NOTE.REST, dur: 0.5, vel: 0    },
    { freq: NOTE.A4, dur: 0.5,  vel: 0.35 },
  ],

  bass: [
    { freq: NOTE.A3, dur: 0.5, vel: 0.3  },
    { freq: NOTE.REST, dur: 0.5, vel: 0   },
    { freq: NOTE.A3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.G3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.F3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.REST, dur: 0.5, vel: 0   },
    { freq: NOTE.F3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.E3, dur: 0.5, vel: 0.3  },
    { freq: NOTE.A3, dur: 0.5, vel: 0.3  },
    { freq: NOTE.REST, dur: 0.5, vel: 0   },
    { freq: NOTE.A3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.D3, dur: 0.5, vel: 0.25 },
    { freq: NOTE.E3, dur: 1,   vel: 0.3  },
    { freq: NOTE.A3, dur: 1,   vel: 0.3  },
  ],

  drums: [
    { type: 'kick',  beat: 0,    vel: 0.35 },
    { type: 'hihat', beat: 0.25, vel: 0.15 },
    { type: 'hihat', beat: 0.5,  vel: 0.2  },
    { type: 'hihat', beat: 0.75, vel: 0.15 },
    { type: 'snare', beat: 1,    vel: 0.3  },
    { type: 'hihat', beat: 1.25, vel: 0.15 },
    { type: 'hihat', beat: 1.5,  vel: 0.2  },
    { type: 'kick',  beat: 1.75, vel: 0.3  },
    { type: 'kick',  beat: 2,    vel: 0.35 },
    { type: 'hihat', beat: 2.5,  vel: 0.2  },
    { type: 'snare', beat: 3,    vel: 0.3  },
    { type: 'hihat', beat: 3.5,  vel: 0.2  },
  ],
};
```

---

### Music Playback Engine

The playback engine reads track definitions and schedules Web Audio API nodes.

#### Note Scheduling

```js
/** Schedule a single voice (melody, bass, or harmony) */
#scheduleVoice(notes, waveform, startTime, beatDuration) {
  const ctx = this.#audio.ctx;
  let t = startTime;

  notes.forEach(({ freq, dur, vel }) => {
    const noteDuration = dur * beatDuration;

    if (freq > 0) { // skip rests
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = waveform;
      osc.frequency.setValueAtTime(freq, t);

      // ADSR-like envelope: attack 10ms, sustain, release 30ms
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(vel, t + 0.01);          // attack
      gain.gain.setValueAtTime(vel, t + noteDuration - 0.03);    // sustain
      gain.gain.linearRampToValueAtTime(0, t + noteDuration);     // release

      osc.connect(gain);
      gain.connect(this.#audio.musicBus);

      osc.start(t);
      osc.stop(t + noteDuration);
    }

    t += noteDuration;
  });

  return t; // return end time for loop scheduling
}
```

#### Procedural Drum Synthesis

```js
/** Generate a kick drum: sine sweep 150→50 Hz */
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

/** Generate a snare: noise burst + mid-range body */
#playSnare(when, vel = 0.25) {
  const ctx = this.#audio.ctx;
  const sampleRate = ctx.sampleRate;
  const duration = 0.12;

  // Noise component
  const noiseLen = sampleRate * duration;
  const noiseBuf = ctx.createBuffer(1, noiseLen, sampleRate);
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

  // Body (sine)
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

/** Generate a hi-hat: filtered noise, very short */
#playHiHat(when, vel = 0.15) {
  const ctx = this.#audio.ctx;
  const duration = 0.05;
  const noiseLen = ctx.sampleRate * duration;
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

/** Schedule a bar of drums */
#scheduleDrumBar(pattern, barStartTime, beatDuration) {
  pattern.forEach(({ type, beat, vel }) => {
    const when = barStartTime + beat * beatDuration;
    switch (type) {
      case 'kick':  this.#playKick(when, vel); break;
      case 'snare': this.#playSnare(when, vel); break;
      case 'hihat': this.#playHiHat(when, vel); break;
    }
  });
}
```

#### Full Track Start with Looping

```js
#startTrack(trackDef, name, fadeInDuration) {
  const ctx = this.#audio.ctx;
  const beatDuration = 60 / trackDef.bpm; // seconds per beat
  const startTime = ctx.currentTime + 0.05; // tiny lookahead buffer

  // Schedule melody
  let melodyEnd = startTime;
  if (trackDef.melody) {
    melodyEnd = this.#scheduleVoice(
      trackDef.melody, trackDef.waveforms?.melody || 'square',
      startTime, beatDuration
    );
  }

  // Schedule bass
  if (trackDef.bass) {
    this.#scheduleVoice(
      trackDef.bass, trackDef.waveforms?.bass || 'triangle',
      startTime, beatDuration
    );
  }

  // Schedule harmony
  if (trackDef.harmony) {
    this.#scheduleVoice(
      trackDef.harmony, trackDef.waveforms?.harmony || 'sine',
      startTime, beatDuration
    );
  }

  // Schedule drums (loop drums per bar to fill melody duration)
  if (trackDef.drums) {
    const barDuration = 4 * beatDuration; // assume 4/4 time
    let drumTime = startTime;
    while (drumTime < melodyEnd) {
      this.#scheduleDrumBar(trackDef.drums, drumTime, beatDuration);
      drumTime += barDuration;
    }
  }

  // Looping: schedule next iteration before current one ends
  let loopTimer = null;
  if (trackDef.loop) {
    const trackDuration = melodyEnd - startTime;
    const scheduleAhead = Math.max(trackDuration - 0.5, 0.5); // schedule 500ms before end

    loopTimer = setTimeout(() => {
      if (this.#currentTrack?.name === name && this.#isPlaying) {
        this.#currentTrack = this.#startTrack(trackDef, name, 0);
      }
    }, scheduleAhead * 1000);
  }

  return { name, loopTimer };
}
```

### Cross-Fading Between Tracks

```js
#fadeOut(track, duration) {
  // Since we're using pre-scheduled nodes that auto-stop,
  // we fade the music bus gain briefly, then clear the loop timer
  if (track.loopTimer) clearTimeout(track.loopTimer);

  const bus = this.#audio.musicBus;
  const now = this.#audio.ctx.currentTime;
  bus.gain.setValueAtTime(bus.gain.value, now);
  bus.gain.linearRampToValueAtTime(0, now + duration);

  // Restore music bus gain after fade for the new track
  setTimeout(() => {
    bus.gain.setValueAtTime(0.4, this.#audio.ctx.currentTime);
  }, duration * 1000 + 50);
}
```

### Scene-to-Music Mapping

```js
// In SceneManager.js or Game.js
const SCENE_MUSIC = {
  menu:          'menu',
  levelIntro:    null,            // no change — keep current
  show:          'gameplay',      // switches at level start
  attempt:       null,            // keep gameplay track
  result:        null,            // keep gameplay track
  levelComplete: 'levelComplete', // victory jingle (no loop)
  gameOver:      'gameOver',      // sad tune (no loop)
};

// On scene transition:
onSceneChange(sceneName) {
  const trackName = SCENE_MUSIC[sceneName];
  if (trackName === null) return;                // don't change music
  if (trackName === undefined) {
    this.musicEngine.stop();                     // unknown scene, stop music
    return;
  }
  this.musicEngine.play(trackName);
}

// Special case: switch to 'boss' track at level 5+
onLevelStart(level) {
  if (level >= 5) {
    this.musicEngine.play('boss');
  } else {
    this.musicEngine.play('gameplay');
  }
}
```

### Dynamic Music Features

#### 1. Intensity Scaling

Music can respond to game events by adjusting the music bus gain or switching tracks:

```js
// Increase intensity after each correct answer in a streak
onCorrectAnswer(streakCount) {
  const intensityBoost = Math.min(streakCount * 0.03, 0.15);
  this.#audio.musicBus.gain.value = 0.4 + intensityBoost;
}

// Reset on mistake
onMistake() {
  this.#audio.musicBus.gain.value = 0.4;
}
```

#### 2. Muting Music During Show Phase

During the Show Phase, music can duck (reduce volume) so the show pips are clearly audible:

```js
// In ShowScene.js
enter() {
  // Duck music during show phase
  this.musicEngine.duck(0.15, 0.3); // reduce to 15% over 300ms
}

exit() {
  // Restore music volume
  this.musicEngine.unduck(0.3); // restore over 300ms
}

// In MusicEngine
duck(targetGain, duration) {
  const bus = this.#audio.musicBus;
  const now = this.#audio.ctx.currentTime;
  bus.gain.setValueAtTime(bus.gain.value, now);
  bus.gain.linearRampToValueAtTime(targetGain, now + duration);
}

unduck(duration) {
  const bus = this.#audio.musicBus;
  const now = this.#audio.ctx.currentTime;
  bus.gain.setValueAtTime(bus.gain.value, now);
  bus.gain.linearRampToValueAtTime(0.4, now + duration);
}
```

#### 3. Adding New Songs

To add a new song, define a `TrackDefinition` object and register it:

```js
const TRACK_MY_NEW_SONG = {
  bpm: 120,
  key: 'C',
  loop: true,
  waveforms: { melody: 'square', bass: 'triangle' },
  melody: [
    { freq: NOTE.C4, dur: 1, vel: 0.35 },
    { freq: NOTE.E4, dur: 1, vel: 0.35 },
    // ... more notes
  ],
  bass: [
    { freq: NOTE.C3, dur: 2, vel: 0.25 },
    // ... more notes
  ],
};

// Register in MusicEngine.init()
this.#tracks.set('myNewSong', TRACK_MY_NEW_SONG);
```

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Music engine | Procedural (Web Audio API oscillators) | Zero file downloads; tiny bundle; fully customisable |
| Number of tracks | 5 (menu, gameplay, level complete, game over, boss) | Covers all emotional states without bloating scope |
| Default BPM | Varies per track (80–150) | Matches emotional tone of each scene |
| Music bus gain | 0.4 (40% of master) | Music stays behind SFX — never competes with feedback |
| Waveforms | Square (melody), triangle (bass), sine (harmony) | Chiptune aesthetic matches pixel art style |
| Looping method | `setTimeout` to re-schedule before track ends | Simple; avoids complex clock sync for a small game |
| Cross-fade duration | 0.5 s | Quick enough to not feel sluggish; long enough to not click |
| Musical key | C major / A minor | Simple, bright, universally pleasant |
| Time signature | 4/4 | Standard; easy to program and understand |
| Note envelope | 10 ms attack, 30 ms release | Prevents clicks on note start/end without sounding mushy |
| Show Phase duck | Music at 15% during sequence display | Show pips must be clearly audible |
| Max polyphony | ~8–12 simultaneous nodes (melody + bass + harmony + drums) | Stays within Web Audio performance budget |

---

## Pitfalls

1. **Music too loud vs SFX** — If the music bus isn't lower than the SFX bus, players can't hear feedback sounds. Keep music bus at 0.4 and SFX bus at 1.0.
2. **Click/pop on note transitions** — Oscillators that start or stop at non-zero gain produce audible clicks. Always use a tiny attack (10 ms) and release (30 ms) envelope on every note.
3. **Timing drift with `setTimeout`** — `setTimeout` jitters ±15 ms. For note scheduling within a single track playback, use `ctx.currentTime` offsets. Only use `setTimeout` for the loop re-trigger (which has tolerance).
4. **Not stopping old track on scene change** — If you start a new track without stopping the old one, two tracks play simultaneously. Always fade out the current track first.
5. **Too many oscillators** — Each note creates a new `OscillatorNode`. A 32-note melody + 16-note bass + drums = ~60 nodes scheduled. This is fine for modern browsers but test on low-end mobile.
6. **Music during mobile locked state** — If the player locks their phone, audio context may suspend. On resume, check `ctx.state` and call `ctx.resume()` again.
7. **Forgetting to clear loop timers** — When switching tracks, always `clearTimeout` on the previous track's loop timer or the old track will restart unexpectedly.
8. **All songs sound the same** — Vary BPM, key, waveform, and rhythm patterns between tracks. The menu theme should feel distinctly different from the gameplay theme.
9. **No silence option** — Some players hate game music. The mute toggle must stop music as well as SFX. Consider a separate "music off / SFX only" toggle.

---

## Checklists

### Music System Setup
- [ ] `MusicEngine` class created with `init()`, `play()`, `stop()`, `pause()`, `resume()`
- [ ] Music bus (`musicGain`) connected to master gain at 0.4
- [ ] `NOTE` frequency constants defined for octaves 3–5
- [ ] All 5 tracks registered in `#tracks` Map during `init()`
- [ ] Scene-to-music mapping defined and wired to SceneManager

### Track Quality
- [ ] Menu theme ("Kraken's Cove") is catchy and loops seamlessly
- [ ] Gameplay theme ("Tentacle Tango") maintains energy without being distracting
- [ ] Level Complete jingle plays once and stops (no loop)
- [ ] Game Over theme is gentle and reflective (not punishing)
- [ ] Boss theme feels more intense than standard gameplay
- [ ] All tracks use note envelopes (10 ms attack, 30 ms release) — no clicks/pops

### Cross-Fading & Transitions
- [ ] Switching tracks fades out old, fades in new over 0.5 s
- [ ] Old track loop timer is cleared on switch
- [ ] Music ducks to 15% during Show Phase
- [ ] Music restores after Show Phase exit
- [ ] Non-looping tracks (jingles) stop cleanly after playing once

### Drums (if present)
- [ ] Kick synthesised as sine sweep 150→50 Hz
- [ ] Snare synthesised as noise burst + sine body
- [ ] Hi-hat synthesised as short filtered noise (highpass 7 kHz)
- [ ] Drum pattern loops correctly within each bar
- [ ] Drums stay quieter than melody (vel ≤ 0.35)

### Integration
- [ ] `MusicEngine` receives reference to `Audio` system
- [ ] Music works with mute toggle (master gain 0 stops all audio)
- [ ] Music resumes correctly after mobile audio unlock
- [ ] Adding a new song only requires defining a `TrackDefinition` + `tracks.set()`
- [ ] Music and SFX coexist without clipping or muddiness

### Performance
- [ ] Total simultaneous oscillator nodes stays under 15
- [ ] No retained references to stopped oscillators
- [ ] Noise buffers for drums are small (< 0.15 s × sample rate)
- [ ] `setTimeout` loop re-trigger jitter is inaudible (scheduled 500 ms early)
- [ ] Music system works on mobile Chrome, Safari, Firefox

---

## Mini Examples

### Quick-Start: Adding Music to the Game

```js
// In Game.js
import { MusicEngine } from './systems/MusicEngine.js';

class Game {
  #musicEngine;

  async init() {
    this.audio.init();
    this.#musicEngine = new MusicEngine(this.audio);
    this.#musicEngine.init();

    // Start menu music
    this.#musicEngine.play('menu');
  }

  onSceneChange(sceneName) {
    const mapping = {
      menu: 'menu',
      show: 'gameplay',
      levelComplete: 'levelComplete',
      gameOver: 'gameOver',
    };
    const track = mapping[sceneName];
    if (track) this.#musicEngine.play(track);
  }
}
```

### Creating a Custom Melody

```js
// Step 1: Import notes
import { NOTE } from './systems/MusicNotes.js';

// Step 2: Write your melody as note events
// Tip: Hum/whistle the tune first, then map to notes
const MY_MELODY = [
  { freq: NOTE.C4, dur: 1,   vel: 0.35 },  // "Kra-"
  { freq: NOTE.E4, dur: 0.5, vel: 0.35 },  // "-ken"
  { freq: NOTE.G4, dur: 0.5, vel: 0.4  },  // "smash"
  { freq: NOTE.A4, dur: 1,   vel: 0.4  },  // "the"
  { freq: NOTE.G4, dur: 1,   vel: 0.35 },  // "house!"
  { freq: NOTE.REST, dur: 1, vel: 0    },  // (breath)
];

// Step 3: Wrap in a track definition
const TRACK_CUSTOM = {
  bpm: 120,
  key: 'C',
  loop: true,
  waveforms: { melody: 'square', bass: 'triangle' },
  melody: MY_MELODY,
  bass: [
    { freq: NOTE.C3, dur: 2, vel: 0.25 },
    { freq: NOTE.F3, dur: 2, vel: 0.2  },
    { freq: NOTE.G3, dur: 2, vel: 0.2  },
  ],
};
```
