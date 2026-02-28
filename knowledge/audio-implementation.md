---
connects_to:
  - ../plans/architecture.md
purpose: "Define Web Audio API patterns, fallback strategies, latency management, mixing architecture, mute controls, and performance constraints for Kraken Memory-Smash audio"
owner: "claude"
last_updated: "2026-02-28"
---

# Audio Implementation Knowledge

## Summary

This file is the engineering companion to `sound-design.md`. While that file defines *what* sounds to play and *when*, this file defines *how* to implement the audio system using the Web Audio API. It covers the AudioContext lifecycle, procedural sound generation, gain node mixing architecture, mobile unlock, mute/volume persistence, and performance guardrails. **All audio is 100% procedural — no `.wav` files are used in this project.**

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §9 Audio Design — Approach | Implements the "100% procedural Web Audio API" strategy |
| §9 Audio Design — Audio Module | Provides full implementation patterns for the `Audio` class |
| §9 Audio Design — Mobile Autoplay | Implements the `#unlockMobile()` pattern |
| §5 Game Architecture — Module Overview | Defines the `Audio` system's interface and integration points |
| §11 Performance Considerations | Audio-specific performance budgets and optimisations |

---

## Guidelines

### Audio Graph Architecture

```
┌────────────────────────────────────────────────┐
│ AudioContext                                    │
│                                                 │
│  OscillatorNode ──┐                             │
│  OscillatorNode ──┤                             │
│  BufferSource   ──┼──→ MasterGainNode ──→ Destination
│  BufferSource   ──┤                             │
│  ...            ──┘                             │
│                                                 │
└────────────────────────────────────────────────┘
```

- **One AudioContext** for the entire game (created once in `Audio.init()`).
- **One MasterGainNode** controls global volume and mute.
- Each sound creates a **short-lived source node** (OscillatorNode or AudioBufferSourceNode) connected to the master gain.
- Source nodes are **not reused** — they are created per play call and garbage collected after finishing.

### AudioContext Lifecycle

```js
class Audio {
  #ctx = null;
  #masterGain = null;
  #buffers = new Map();  // name → AudioBuffer

  init() {
    this.#ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.#masterGain = this.#ctx.createGain();
    this.#masterGain.gain.value = 0.7; // default volume
    this.#masterGain.connect(this.#ctx.destination);
    this.#unlockMobile();
  }

  get context() { return this.#ctx; }
  get currentTime() { return this.#ctx.currentTime; }
}
```

### Mobile Unlock Pattern

```js
#unlockMobile() {
  const resume = () => {
    if (this.#ctx.state === 'suspended') {
      this.#ctx.resume();
    }
    document.removeEventListener('pointerdown', resume);
    document.removeEventListener('keydown', resume);
  };
  document.addEventListener('pointerdown', resume, { once: true });
  document.addEventListener('keydown', resume, { once: true });
}
```

**Key details:**
- Listen on both `pointerdown` and `keydown` to cover touch, mouse, and keyboard users.
- Use `{ once: true }` to auto-remove the listener after first trigger.
- Call `resume()` — it returns a Promise, but we don't need to await it.
- All `play*()` methods must check `this.#ctx.state !== 'closed'` before scheduling.

### Procedural Sound Generation

#### Pattern: Play-and-forget oscillator

```js
playTone(frequency, duration, waveform = 'sine', volume = 0.5) {
  const ctx = this.#ctx;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = waveform;
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.linearRampToValueAtTime(0, now + duration);

  osc.connect(gain);
  gain.connect(this.#masterGain);

  osc.start(now);
  osc.stop(now + duration + 0.05); // small buffer to avoid click
}
```

#### Pattern: Frequency sweep

```js
playSweep(startFreq, endFreq, duration, waveform = 'sine', volume = 0.5) {
  const ctx = this.#ctx;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = waveform;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.linearRampToValueAtTime(endFreq, now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.linearRampToValueAtTime(0, now + duration);

  osc.connect(gain);
  gain.connect(this.#masterGain);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}
```

#### Pattern: Noise burst

```js
#createNoiseBuffer(duration) {
  const sampleRate = this.#ctx.sampleRate;
  const length = Math.ceil(sampleRate * duration);
  const buffer = this.#ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

playNoise(duration, filterFreq = 1000, volume = 0.3) {
  const ctx = this.#ctx;
  const now = ctx.currentTime;

  const source = ctx.createBufferSource();
  source.buffer = this.#createNoiseBuffer(duration);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.linearRampToValueAtTime(0, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(this.#masterGain);

  source.start(now);
}
```

### Procedural AudioBuffer Generation

For complex textured sounds (splash, wood crack) that combine noise with tonal elements, you can pre-generate `AudioBuffer` objects at init time. This gives you replayable buffers with zero network requests:

```js
#createProceduralBuffer(duration, generatorFn) {
  const sampleRate = this.#ctx.sampleRate;
  const length = Math.ceil(sampleRate * duration);
  const buffer = this.#ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  generatorFn(data, sampleRate, length);
  return buffer;
}

// Generate splash: white noise bandpassed 200-600 Hz + sine sweep 300→100 Hz
#generateSplash() {
  return this.#createProceduralBuffer(0.4, (data, sr, len) => {
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const noise = (Math.random() * 2 - 1) * Math.exp(-t * 5);
      const sweep = Math.sin(2 * Math.PI * (300 - 200 * (t / 0.4)) * t) * Math.exp(-t * 4);
      data[i] = (noise * 0.5 + sweep * 0.5) * Math.exp(-t * 3);
    }
  });
}

// Generate wood crack: short noise burst + sine pop at 150 Hz
#generateWoodCrack() {
  return this.#createProceduralBuffer(0.2, (data, sr, len) => {
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const noise = (Math.random() * 2 - 1) * Math.exp(-t * 30);
      const tone = Math.sin(2 * Math.PI * 150 * t) * Math.exp(-t * 50);
      data[i] = (noise * 0.6 + tone * 0.4) * Math.exp(-t * 25);
    }
  });
}
```

Pre-generate these buffers once at init time and store them in `this.#buffers`:

```js
#initProceduralBuffers() {
  this.#buffers.set('splash', this.#generateSplash());
  this.#buffers.set('wood_crack', this.#generateWoodCrack());
}
```

Play them back using `AudioBufferSourceNode`:

```js
playBuffer(name, volume = 0.5) {
  const buffer = this.#buffers.get(name);
  if (!buffer) return;

  const ctx = this.#ctx;
  const now = ctx.currentTime;

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const gain = ctx.createGain();
  gain.gain.value = volume;

  source.connect(gain);
  gain.connect(this.#masterGain);

  source.start(now);
}
```

### Unified Play Interface

```js
// High-level play method used by game code
play(soundName) {
  if (this.#ctx.state === 'closed') return;

  switch (soundName) {
    case 'splash':        this.playBuffer('splash', 0.6); break; // procedural buffer
    case 'tentacle_slam': this.playSweep(80, 40, 0.15, 'sine', 0.5);
                          this.playNoise(0.15, 200, 0.3); break;
    case 'wood_crack':    this.playBuffer('wood_crack', 0.85); break; // procedural buffer
    case 'success_chime': this.playSweep(523, 659, 0.15, 'sine', 0.6);
                          /* hold E5 */ this.playTone(659, 0.15, 'sine', 0.4); break;
    case 'error_buzzer':  this.playTone(200, 0.4, 'square', 0.5); break;
    case 'ui_click':      this.playTone(1000, 0.05, 'sine', 0.3); break;
    case 'level_fanfare': this.#playFanfare(); break;
    case 'show_pip':      this.playTone(800, 0.1, 'sine', 0.2); break;
  }
}
```

### Volume & Mute Persistence

```js
setVolume(v) {
  const clamped = Math.max(0, Math.min(1, v));
  this.#masterGain.gain.value = clamped;
  this.#savePrefs();
}

toggleMute() {
  if (this.#masterGain.gain.value > 0) {
    this._prevVolume = this.#masterGain.gain.value;
    this.#masterGain.gain.value = 0;
  } else {
    this.#masterGain.gain.value = this._prevVolume || 0.7;
  }
  this.#savePrefs();
}

#savePrefs() {
  try {
    localStorage.setItem('kraken_audioPrefs', JSON.stringify({
      muted: this.#masterGain.gain.value === 0,
      volume: this.#masterGain.gain.value || this._prevVolume || 0.7,
    }));
  } catch { /* quota exceeded — ignore */ }
}

loadPrefs() {
  try {
    const prefs = JSON.parse(localStorage.getItem('kraken_audioPrefs'));
    if (prefs) {
      this.#masterGain.gain.value = prefs.muted ? 0 : prefs.volume;
      this._prevVolume = prefs.volume;
    }
  } catch { /* corrupt data — use defaults */ }
}
```

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| API | Web Audio API | Low latency, no dependencies, works everywhere |
| No `<audio>` elements | Correct | `<audio>` has unpredictable latency (100–300 ms); not suitable for game SFX |
| No Howler.js | Correct | Zero runtime dependencies policy; Web Audio API is sufficient |
| AudioContext count | 1 per game | Multiple contexts waste resources and complicate mixing |
| Source node reuse | Never reuse | Source nodes are one-shot by spec; create fresh each time |
| Noise buffer caching | Cache one per duration | Avoid regenerating random data every call |
| Procedural buffer caching | Generate at init, store in Map | Splash and wood crack are pre-generated once as AudioBuffers |
| .wav files | None — all audio is procedural | Zero network requests; zero external audio assets |

---

## Pitfalls

1. **Creating multiple AudioContexts** — Browsers limit the number of active contexts (usually 6). Create one and reuse it.
2. **Reusing source nodes** — `OscillatorNode` and `AudioBufferSourceNode` can only be started once. Always create a new one per `play()` call.
3. **Not handling `suspended` state** — On mobile, `ctx.state === 'suspended'` means no sound. Check state before scheduling; call `resume()` on interaction.
4. **Click/pop on sound start/stop** — Instant gain changes cause audible clicks. Always ramp gain to 0 before stopping, and add a 0.05s buffer after `osc.stop()`.
5. **Memory leak from gain nodes** — If you create gain nodes in a loop without connecting them to a destination, they may not be collected. Always connect the full chain.
6. **Procedural buffer generation timing** — Generate all procedural `AudioBuffer`s (splash, wood crack) during `init()`, not during gameplay. Buffer creation is synchronous but allocates memory.
7. **Safari `webkitAudioContext`** — Older Safari versions use the prefixed constructor. Always use `new (window.AudioContext || window.webkitAudioContext)()`.

---

## Checklists

### Audio System Setup
- [ ] Single AudioContext created in `Audio.init()`
- [ ] MasterGainNode connected to destination
- [ ] Default volume set to 0.7
- [ ] Mobile unlock listener on `pointerdown` and `keydown`
- [ ] `webkitAudioContext` fallback in constructor
- [ ] Procedural buffers (splash, wood crack) generated during `init()`

### Procedural Sound Verification
- [ ] Success chime: sine C5→E5, 0.3s, sounds bright and rising
- [ ] Error buzzer: square 200 Hz, 0.4s, sounds low and flat
- [ ] Tentacle slam: sine sweep 80→40 Hz + noise burst, 0.3s, sounds impactful
- [ ] UI click: sine 1000 Hz, 0.05s, sounds clean and quick
- [ ] Level fanfare: three staggered tones (C5, E5, G5), sounds triumphant
- [ ] Show pip: sine 800 Hz, 0.1s, sounds like a soft notification
- [ ] No clicks or pops at start/end of any sound

### Procedural Buffer Verification
- [ ] `splash` buffer plays correctly — sounds like a water splash
- [ ] `wood_crack` buffer plays correctly — sounds like a snappy wood crack
- [ ] Buffers are generated once at init, not per play call
- [ ] No clicks or pops at start/end of any procedural buffer

### Volume & Mute Verification
- [ ] Volume slider/control adjusts master gain 0.0–1.0
- [ ] Mute sets gain to 0.0 and stores previous value
- [ ] Unmute restores previous volume
- [ ] Preferences persist in localStorage as `kraken_audioPrefs`
- [ ] Preferences load correctly on game start
- [ ] Corrupt localStorage data doesn't crash the game

---

## Mini Examples

### Complete Audio class skeleton

```js
export class Audio {
  #ctx;
  #masterGain;
  #buffers = new Map();  // name → procedurally generated AudioBuffer
  _prevVolume = 0.7;

  init() {
    this.#ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.#masterGain = this.#ctx.createGain();
    this.#masterGain.gain.value = 0.7;
    this.#masterGain.connect(this.#ctx.destination);
    this.#unlockMobile();
    this.#initProceduralBuffers();
    this.loadPrefs();
  }

  play(soundName) { /* switch statement — see Unified Play Interface above */ }

  // ... procedural methods, volume methods, etc.
}
```

### Integration with Game class

```js
// In game.js
import { Audio } from './systems/Audio.js';

class Game {
  #audio = new Audio();

  init() {
    this.#audio.init();
    // No async loading needed — all sounds are procedural
  }

  // Pass audio to scenes
  createScene(name) {
    return new scenes[name]({ audio: this.#audio, /* ... */ });
  }
}
```
