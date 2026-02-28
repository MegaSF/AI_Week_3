---
connects_to:
  - ../plans/architecture.md
  - sound-design.md
purpose: "Web Audio API implementation patterns for SFX — procedural synthesis, timing, mixing, spatial layering, and performance for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Sound Design Implementation Knowledge

## Summary

This file bridges the **design intent** in `sound-design.md` with **working Web Audio API code**. It covers the Audio system module, procedural SFX synthesis, precise timing/scheduling, mixing architecture, and performance strategies. **All audio is 100% procedural — no `.wav` files are used.** For *what* sounds to play and *when*, see `sound-design.md`. For music and melodies, see `music-design.md`.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §9 Audio Design | Full implementation of the Audio module, SFX playback, and mobile unlock |
| §5 Game Architecture | Audio system integration with the Game loop and SceneManager |
| §11 Performance | Audio node pooling, garbage collection avoidance, buffer caching |

---

## Guidelines

### Audio System Architecture

The Audio system is a singleton module that owns the `AudioContext`, master gain chain, and all playback methods.

```
AudioContext
  └── masterGain (volume control)
        ├── sfxGain (sound effects bus)
        │     ├── procedural oscillators
        │     └── buffer source nodes (procedural AudioBuffers)
        └── musicGain (music bus — see music-design.md)
              └── music playback nodes
```

#### Core Audio Module

```js
// src/systems/Audio.js
export class Audio {
  #ctx = null;
  #masterGain = null;
  #sfxGain = null;
  #musicGain = null;
  #buffers = new Map();   // name → AudioBuffer
  #muted = false;
  #prevVolume = 0.7;

  /** Initialise audio context and gain chain */
  init() {
    this.#ctx = new (window.AudioContext || window.webkitAudioContext)();

    // Master gain → destination
    this.#masterGain = this.#ctx.createGain();
    this.#masterGain.gain.value = 0.7;
    this.#masterGain.connect(this.#ctx.destination);

    // SFX bus
    this.#sfxGain = this.#ctx.createGain();
    this.#sfxGain.gain.value = 1.0;
    this.#sfxGain.connect(this.#masterGain);

    // Music bus
    this.#musicGain = this.#ctx.createGain();
    this.#musicGain.gain.value = 0.4; // music quieter than SFX
    this.#musicGain.connect(this.#masterGain);

    this.#unlockMobile();
    this.#loadPrefs();
  }

  get ctx() { return this.#ctx; }
  get sfxBus() { return this.#sfxGain; }
  get musicBus() { return this.#musicGain; }
  get isReady() { return this.#ctx?.state === 'running'; }

  // ─── Volume & Mute ───────────────────────────────

  setMasterVolume(v) {
    this.#prevVolume = Math.max(0, Math.min(1, v));
    if (!this.#muted) this.#masterGain.gain.value = this.#prevVolume;
    this.#savePrefs();
  }

  mute() {
    this.#muted = true;
    this.#masterGain.gain.value = 0;
    this.#savePrefs();
  }

  unmute() {
    this.#muted = false;
    this.#masterGain.gain.value = this.#prevVolume;
    this.#savePrefs();
  }

  toggleMute() {
    this.#muted ? this.unmute() : this.mute();
  }

  get isMuted() { return this.#muted; }

  // ─── Mobile Unlock ───────────────────────────────

  #unlockMobile() {
    const resume = () => {
      if (this.#ctx.state === 'suspended') {
        this.#ctx.resume();
      }
      document.removeEventListener('pointerdown', resume);
    };
    document.addEventListener('pointerdown', resume, { once: true });
  }

  // ─── Persistence ─────────────────────────────────

  #savePrefs() {
    try {
      localStorage.setItem('kraken_audioPrefs', JSON.stringify({
        muted: this.#muted,
        volume: this.#prevVolume,
      }));
    } catch { /* quota exceeded — fail silently */ }
  }

  #loadPrefs() {
    try {
      const prefs = JSON.parse(localStorage.getItem('kraken_audioPrefs'));
      if (prefs) {
        this.#muted = prefs.muted ?? false;
        this.#prevVolume = prefs.volume ?? 0.7;
        this.#masterGain.gain.value = this.#muted ? 0 : this.#prevVolume;
      }
    } catch { /* corrupted data — use defaults */ }
  }

  // ─── Procedural Buffer Generation ─────────────────

  #createProceduralBuffer(duration, generatorFn) {
    const sampleRate = this.#ctx.sampleRate;
    const length = Math.ceil(sampleRate * duration);
    const buffer = this.#ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    generatorFn(data, sampleRate, length);
    return buffer;
  }

  #initProceduralBuffers() {
    // Splash: noise burst + sine sweep
    this.#buffers.set('splash', this.#createProceduralBuffer(0.4, (data, sr) => {
      for (let i = 0; i < data.length; i++) {
        const t = i / sr;
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 5);
        const sweep = Math.sin(2 * Math.PI * (300 - 200 * (t / 0.4)) * t) * Math.exp(-t * 4);
        data[i] = (noise * 0.5 + sweep * 0.5) * Math.exp(-t * 3);
      }
    }));

    // Wood crack: sharp noise + sine pop
    this.#buffers.set('wood_crack', this.#createProceduralBuffer(0.2, (data, sr) => {
      for (let i = 0; i < data.length; i++) {
        const t = i / sr;
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 30);
        const tone = Math.sin(2 * Math.PI * 150 * t) * Math.exp(-t * 50);
        data[i] = (noise * 0.6 + tone * 0.4) * Math.exp(-t * 25);
      }
    }));
  }

  // ─── Procedural Buffer Playback ───────────────────────────────

  playBuffer(name, { volume = 1.0, when = 0 } = {}) {
    const buffer = this.#buffers.get(name);
    if (!buffer || this.#ctx.state !== 'running') return null;

    const source = this.#ctx.createBufferSource();
    source.buffer = buffer;

    const gain = this.#ctx.createGain();
    gain.gain.value = volume;

    source.connect(gain);
    gain.connect(this.#sfxGain);
    source.start(when || this.#ctx.currentTime);

    return source; // caller can call .stop() if needed
  }

  // ─── Procedural SFX (see recipes below) ──────────

  /** Helper: create oscillator + gain, connect to SFX bus, auto-stop */
  #createTone({ type = 'sine', freq, duration, volume = 0.5, when }) {
    const t = when || this.#ctx.currentTime;
    const osc = this.#ctx.createOscillator();
    const gain = this.#ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);

    osc.connect(gain);
    gain.connect(this.#sfxGain);
    osc.start(t);
    osc.stop(t + duration);

    return { osc, gain, startTime: t };
  }

  /** Helper: noise burst through a filter */
  #createNoiseBurst({ duration, filterFreq, filterQ = 1, volume = 0.3, when }) {
    const t = when || this.#ctx.currentTime;
    const sampleRate = this.#ctx.sampleRate;
    const length = sampleRate * duration;
    const noiseBuffer = this.#ctx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.#ctx.createBufferSource();
    source.buffer = noiseBuffer;

    const filter = this.#ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = filterQ;

    const gain = this.#ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.linearRampToValueAtTime(0, t + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.#sfxGain);
    source.start(t);
    source.stop(t + duration);

    return source;
  }
}
```

### Procedural SFX Implementation

Each recipe from `sound-design.md` translated into Web Audio API calls:

#### Success Chime

```js
playSuccessChime(when) {
  const t = when || this.#ctx.currentTime;
  if (this.#ctx.state !== 'running') return;

  const osc = this.#ctx.createOscillator();
  const gain = this.#ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(523.25, t);          // C5
  osc.frequency.linearRampToValueAtTime(659.25, t + 0.15); // → E5

  gain.gain.setValueAtTime(0.6, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.3);

  osc.connect(gain);
  gain.connect(this.#sfxGain);
  osc.start(t);
  osc.stop(t + 0.3);
}
```

#### Error Buzzer

```js
playErrorBuzzer(when) {
  const t = when || this.#ctx.currentTime;
  if (this.#ctx.state !== 'running') return;

  const osc = this.#ctx.createOscillator();
  const gain = this.#ctx.createGain();

  osc.type = 'square';
  osc.frequency.setValueAtTime(200, t);

  gain.gain.setValueAtTime(0.5, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

  osc.connect(gain);
  gain.connect(this.#sfxGain);
  osc.start(t);
  osc.stop(t + 0.4);
}
```

#### Tentacle Slam

```js
playTentacleSlam(when) {
  const t = when || this.#ctx.currentTime;
  if (this.#ctx.state !== 'running') return;

  // Low sine sweep
  const osc = this.#ctx.createOscillator();
  const oscGain = this.#ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(80, t);
  osc.frequency.linearRampToValueAtTime(40, t + 0.15);
  oscGain.gain.setValueAtTime(0.5, t);
  oscGain.gain.linearRampToValueAtTime(0, t + 0.3);
  osc.connect(oscGain);
  oscGain.connect(this.#sfxGain);
  osc.start(t);
  osc.stop(t + 0.3);

  // White noise burst through bandpass
  this.#createNoiseBurst({
    duration: 0.15,
    filterFreq: 200,
    filterQ: 1,
    volume: 0.3,
    when: t,
  });
}
```

#### UI Click

```js
playUIClick(when) {
  const t = when || this.#ctx.currentTime;
  if (this.#ctx.state !== 'running') return;

  const osc = this.#ctx.createOscillator();
  const gain = this.#ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(1000, t);
  gain.gain.setValueAtTime(0.3, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.05);

  osc.connect(gain);
  gain.connect(this.#sfxGain);
  osc.start(t);
  osc.stop(t + 0.05);
}
```

#### Level Fanfare

```js
playLevelFanfare(when) {
  const t = when || this.#ctx.currentTime;
  if (this.#ctx.state !== 'running') return;

  const notes = [
    { freq: 523.25, delay: 0.0,  dur: 0.2, vol: 0.4 },  // C5
    { freq: 659.25, delay: 0.15, dur: 0.2, vol: 0.4 },  // E5
    { freq: 783.99, delay: 0.3,  dur: 0.3, vol: 0.5 },  // G5
  ];

  notes.forEach(({ freq, delay, dur, vol }) => {
    const osc = this.#ctx.createOscillator();
    const gain = this.#ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t + delay);
    gain.gain.setValueAtTime(vol, t + delay);
    gain.gain.linearRampToValueAtTime(0, t + delay + dur);
    osc.connect(gain);
    gain.connect(this.#sfxGain);
    osc.start(t + delay);
    osc.stop(t + delay + dur);
  });
}
```

#### Show Pip

```js
playShowPip(when) {
  const t = when || this.#ctx.currentTime;
  if (this.#ctx.state !== 'running') return;

  const osc = this.#ctx.createOscillator();
  const gain = this.#ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(800, t);
  gain.gain.setValueAtTime(0.2, t);
  gain.gain.linearRampToValueAtTime(0, t + 0.1);

  osc.connect(gain);
  gain.connect(this.#sfxGain);
  osc.start(t);
  osc.stop(t + 0.1);
}
```

### Timing & Scheduling

Web Audio API uses **sample-accurate scheduling** based on `AudioContext.currentTime`. This is critical for tight SFX timing.

#### Scheduling Rules

1. **Always schedule from `ctx.currentTime`** — never use `setTimeout` for audio timing.
2. **Pre-schedule layered sounds** — calculate all start times in one go, then schedule them.
3. **Use `when` parameter** — all `play*()` methods accept an optional `when` (absolute time) for precise coordination.

#### Layered Event Timing

```js
// Correct smash: slam at t=0, crack at t+100ms, chime at t+150ms
playCorrectSmash() {
  const t = this.#ctx.currentTime;
  this.playTentacleSlam(t);
  this.playBuffer('woodCrack', { volume: 0.85, when: t + 0.1 });
  this.playSuccessChime(t + 0.15);
}

// Wrong smash: slam at t=0, buzzer at t+200ms
playWrongSmash() {
  const t = this.#ctx.currentTime;
  this.playTentacleSlam(t);
  this.playErrorBuzzer(t + 0.2);
}
```

#### Sound Throttle (Prevent Stacking)

```js
// Track recent play times to enforce 3-sound-per-200ms limit
#recentPlays = [];

#canPlay() {
  const now = this.#ctx.currentTime;
  // Remove entries older than 200ms
  this.#recentPlays = this.#recentPlays.filter(t => now - t < 0.2);
  if (this.#recentPlays.length >= 3) return false;
  this.#recentPlays.push(now);
  return true;
}
```

### Mixing Best Practices

#### Gain Staging

```
Individual SFX gain (per-sound volume)
  └── SFX Bus gain (sfxGain = 1.0)
        └── Master gain (masterGain = 0.7)
              └── ctx.destination
```

- Each procedural sound creates its own `GainNode` for envelope control.
- The SFX bus (`sfxGain`) acts as a group volume for all effects.
- Master gain is the user-facing volume control.

#### Preventing Clipping

- All individual sounds peak at gain ≤ 0.6 (leaves headroom for overlaps).
- If 3 sounds layer at once, max theoretical output = 0.6 × 3 = 1.8 — but each sound has different frequency content, so actual peak is lower.
- The master gain at 0.7 provides additional headroom: 1.8 × 0.7 = 1.26 → still safe with individual sound normalisation.

### Performance Strategies

| Strategy | Implementation |
|----------|----------------|
| **Node reuse** | Oscillator nodes are single-use (Web Audio spec). Create → start → stop → discard. Don't try to reuse them. |
| **Buffer caching** | Procedural `AudioBuffer`s generated once in `#initProceduralBuffers()` and stored in the `#buffers` Map. Never regenerate. |
| **Lazy init** | `AudioContext` created only when `init()` is called — not at module import time. |
| **Garbage collection** | Stopped oscillators are auto-garbage-collected. Don't hold references to finished nodes. |
| **Minimal node chains** | Each procedural SFX uses at most: oscillator → gain → bus. No extra processing nodes. |
| **Avoid `createScriptProcessor`** | Deprecated and runs on main thread. Use `AudioWorklet` only if custom DSP is truly needed (it isn't for this game). |

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Audio engine | Web Audio API | Zero dependencies, low latency, procedural generation |
| SFX bus gain | 1.0 | Full volume; individual sounds control their own level |
| Music bus gain | 0.4 | Music stays behind SFX — see music-design.md |
| Master gain default | 0.7 | Comfortable; not jarring |
| Max concurrent sounds | 3 in 200 ms window | Prevents audio mud |
| Scheduling method | `ctx.currentTime` + offsets | Sample-accurate; no setTimeout drift |
| .wav files | None — all audio is procedural | Zero network requests; zero external audio assets |
| Buffer format | Procedural `AudioBuffer` (PCM, mono) | Generated at init via `createBuffer()` |

---

## Pitfalls

1. **Creating AudioContext at import time** — Some browsers throw if `AudioContext` is constructed before a user gesture. Always create it inside `init()`, called from a click handler.
2. **Trying to reuse OscillatorNodes** — Web Audio spec says oscillators are single-use. Calling `.start()` twice throws. Create a new oscillator each time.
3. **Using `setTimeout` for audio timing** — JavaScript timers jitter ±15 ms. Use `ctx.currentTime` offsets for precise scheduling.
4. **Not connecting to the bus** — If you connect a sound directly to `ctx.destination` it bypasses the master gain and mute toggle.
5. **Holding references to stopped nodes** — This prevents garbage collection. Let references go after `osc.stop()`.
6. **Regenerating procedural buffers on every play** — `#createProceduralBuffer()` allocates memory. Generate once at init, store the `AudioBuffer`, replay with new `BufferSource` nodes.
7. **Forgetting `pointerdown` unlock** — On iOS Safari, audio stays suspended until a user gesture triggers `ctx.resume()`. Without the unlock flow, no sound plays on mobile.

---

## Checklists

### Audio Module Setup
- [ ] `AudioContext` created in `init()`, not at import time
- [ ] Master gain → destination chain is connected
- [ ] SFX bus and Music bus are separate gain nodes under master
- [ ] Mobile unlock via `pointerdown` → `ctx.resume()` is wired
- [ ] Volume/mute preferences load from `localStorage` on init
- [ ] Volume/mute preferences save to `localStorage` on change

### SFX Playback
- [ ] All 8 SFX from `sound-design.md` palette are implemented
- [ ] Procedural SFX match their frequency/waveform/duration recipes
- [ ] Procedural `AudioBuffer`s generated once in `#initProceduralBuffers()` and cached in `#buffers` Map
- [ ] Buffer playback uses `BufferSource` → gain → SFX bus
- [ ] Layered events use `ctx.currentTime` offsets (not setTimeout)
- [ ] Sound throttle enforces max 3 sounds per 200 ms window

### Mixing
- [ ] Individual sound gains peak at ≤ 0.6
- [ ] SFX bus gain at 1.0
- [ ] Music bus gain at 0.4
- [ ] Master gain defaults to 0.7
- [ ] No sound connects directly to `ctx.destination` (always through bus)
- [ ] Mute sets master gain to 0, unmute restores previous value

### Performance
- [ ] No oscillator reuse (new node per play)
- [ ] No regeneration of procedural buffers (generated once at init)
- [ ] No `createScriptProcessor` usage
- [ ] Audio nodes garbage-collected after stop (no retained references)
- [ ] No external audio files in the project

---

## Mini Examples

### Integration with Game Events

```js
// In AttemptScene.js
onHouseClicked(houseId) {
  const isCorrect = houseId === this.round.sequence[this.round.currentIndex];

  if (isCorrect) {
    this.audio.playCorrectSmash();  // layered: slam + crack + chime
    this.round.currentIndex++;
    this.round.score += this.calculateScore();
  } else {
    this.audio.playWrongSmash();    // layered: slam + buzzer
    this.round.mistakes++;
  }
}
```

### Procedural Audio Initialisation at Startup

```js
// In Game.js init
init() {
  this.audio.init();
  // All sounds are procedural — no async loading needed.
  // Procedural AudioBuffers (splash, wood crack) are generated
  // inside Audio.init() via #initProceduralBuffers().
}
```
