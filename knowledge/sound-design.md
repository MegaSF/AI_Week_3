---
connects_to:
  - ../plans/architecture.md
purpose: "Define the SFX palette, sonic feedback rules, layering principles, loudness guidelines, and mobile audio unlock flow for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Sound Design Knowledge

## Summary

Sound design in Kraken Memory-Smash serves one purpose: **reinforce the feedback loop**. Every player action and game event has an associated sound that confirms what happened, whether it was correct or wrong, and how impactful it was. This file defines *what* sounds the game needs, *how* they should feel, and *when* they play. For implementation details (Web Audio API code, mixing, performance), see `sound-design-implementation.md`. For music, melodies, and multi-song support, see `music-design.md`.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §9 Audio Design — SFX List | Expands the SFX table into full design recipes with emotional intent |
| §9 Audio Design — Mobile Autoplay | Defines the user-facing unlock flow and silent fallback behaviour |
| §2 User Experience | Maps sounds to game states and feedback moments |

---

## Guidelines

### SFX Palette

The game uses a small, focused set of 6–8 sounds. Each sound has a clear purpose and emotional register:

| # | Sound | Trigger | Emotional Intent | Duration | Method |
|---|-------|---------|------------------|----------|--------|
| 1 | **Splash** | Kraken appears / level start | Anticipation, energy | 0.4 s | Procedural |
| 2 | **Tentacle Slam** | Kraken starts smash animation | Power, impact | 0.3 s | Procedural |
| 3 | **Wood Crack** | House takes damage | Destruction, satisfaction | 0.2 s | Procedural |
| 4 | **Success Chime** | Correct answer confirmed | Joy, achievement | 0.3 s | Procedural |
| 5 | **Error Buzzer** | Wrong answer | Mild disappointment | 0.4 s | Procedural |
| 6 | **UI Click** | Button press / menu interaction | Confirmation | 0.05 s | Procedural |
| 7 | **Level Fanfare** | Level complete | Triumph | 0.6 s | Procedural |
| 8 | **Show Pip** | Each house highlight in Show Phase | Attention, rhythm | 0.1 s | Procedural |

### Sonic Feedback Rules

1. **Every interaction has a sound** — No silent button presses, no silent state changes.
2. **Correct/wrong are instantly distinguishable** — Success chime is bright and rising; error buzzer is low and flat. A player with eyes closed should know the outcome.
3. **Sound follows action within 50 ms** — Latency above 100 ms feels disconnected. Use Web Audio API scheduling (not `<audio>` elements) for low latency.
4. **Sounds don't stack excessively** — If wood crack and success chime trigger simultaneously, they should be designed to layer cleanly (different frequency ranges).
5. **Volume decreases with repetition** — If the Show Phase plays 5 pips in sequence, each pip can be slightly quieter to avoid fatigue (not mandatory, but nice).

### Layering Principles

Some events trigger multiple sounds simultaneously:

| Event | Sound 1 | Sound 2 | Notes |
|-------|---------|---------|-------|
| Correct smash | Tentacle Slam | Wood Crack + Success Chime | Stagger: slam at t=0, crack at t=100ms, chime at t=150ms |
| Wrong smash | Tentacle Slam | Error Buzzer | Slam at t=0, buzzer at t=200ms |
| Level complete | Level Fanfare | (standalone) | Plays alone for clarity |

**Rule**: Never play more than 3 sounds within a 200 ms window. If more events overlap, drop the lowest-priority sound.

**Priority order** (highest first):
1. Error Buzzer (critical feedback)
2. Success Chime (critical feedback)
3. Wood Crack (satisfying reinforcement)
4. Tentacle Slam (atmosphere)
5. Show Pip (rhythm)
6. UI Click (minor)

### Loudness Guidelines

| Sound Category | Relative Volume | Notes |
|----------------|----------------|-------|
| Feedback (chime, buzzer) | 100% | Must be clearly audible |
| Impact (slam, crack) | 85% | Slightly quieter than feedback |
| Ambient (splash, pip) | 60% | Background level |
| UI (click) | 50% | Subtle, not distracting |

- **Master volume** controlled by a gain node, defaulting to 0.7 (70%).
- **Mute** sets master gain to 0.0; unmute restores previous value.
- **No sounds above 0 dBFS** — all sounds normalised to peak at -3 dBFS to prevent clipping.

### Procedural SFX Recipes

> **All SFX are generated procedurally via the Web Audio API. There are no `.wav` files in this project.** See `agents.md` §3.

#### Splash
```
Noise: white noise burst through bandpass filter (200–600 Hz), 0.4s duration
Tone: sine sweep 300 Hz → 100 Hz over 0.4s
Mix: noise at 0.4 + tone at 0.3
Gain: 0.6 → 0.0 (exponential ramp over 0.4s)
```

#### Wood Crack
```
Noise: short white noise burst through bandpass filter (1000–4000 Hz), 0.05s duration
Tone: sine pop at 150 Hz, 0.02s duration
Mix: noise at 0.6 + tone at 0.4
Envelope: sharp attack, exponential decay over 0.2s total
```

#### Success Chime
```
Oscillator: sine wave
Frequency: C5 (523 Hz) → E5 (659 Hz) ramp over 0.15s, then hold E5 for 0.15s
Gain: 0.6 → 0.0 (linear ramp over 0.3s)
```

#### Error Buzzer
```
Oscillator: square wave
Frequency: 200 Hz (constant)
Gain: 0.5 → 0.0 (exponential ramp over 0.4s)
```

#### Tentacle Slam
```
Oscillator: sine wave, frequency 80 Hz → 40 Hz sweep over 0.15s
Noise: white noise burst through bandpass filter (100–300 Hz), 0.15s duration
Mix: oscillator at 0.5 + noise at 0.3
```

#### UI Click
```
Oscillator: sine wave
Frequency: 1000 Hz
Gain: 0.3 → 0.0 over 0.05s
```

#### Level Fanfare
```
Three staggered sine tones:
  t=0.0s: C5 (523 Hz), gain 0.4, duration 0.2s
  t=0.15s: E5 (659 Hz), gain 0.4, duration 0.2s
  t=0.3s: G5 (784 Hz), gain 0.5, duration 0.3s
Each with gain ramp to 0.0 over its duration.
```

#### Show Pip
```
Oscillator: sine wave
Frequency: 800 Hz
Gain: 0.2 → 0.0 over 0.1s
```

### Mobile Audio Unlock Flow

Mobile browsers block audio playback until a user interaction event. The unlock flow:

1. Game starts with audio in `suspended` state.
2. **First pointerdown event** anywhere → call `AudioContext.resume()`.
3. If the first interaction is "Start" button, the splash sound plays immediately after unlock.
4. If audio fails to unlock, the game continues silently (no blocking, no error shown).
5. Mute state persists via `localStorage` key `kraken_audioPrefs`.

**User-visible behaviour**: The mute icon shows a small "tap to enable sound" tooltip on first load if audio is suspended. This disappears after unlock or after 5 seconds.

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Audio engine | Web Audio API | Low latency, procedural generation, no dependencies |
| Procedural vs recorded | 100% procedural — no .wav files | Zero network requests; deterministic; smaller bundle |
| Master volume default | 0.7 (70%) | Comfortable default; not jarring |
| Mute persistence | localStorage | Player preference should survive refresh |
| Max concurrent sounds | 3 within 200 ms | Prevents audio mud |
| Latency target | < 50 ms from trigger to audible | Feels instant |
| Music / ambient loops | Procedural multi-track system | See `music-design.md` — 5 tracks covering menu, gameplay, level complete, game over, boss |

---

## Pitfalls

1. **No mobile unlock** — Without resuming AudioContext on first interaction, no sound plays on mobile. This is the #1 audio bug.
2. **Sounds all at same pitch/tone** — If success and error sound similar, the player can't distinguish them. Use contrasting frequencies and waveforms.
3. **Too many sounds at once** — Layering 5+ sounds creates mud. Enforce the 3-sound-per-200ms limit.
4. **Procedural buffer generation at init** — Generate all `AudioBuffer` objects (splash, wood crack) during `Audio.init()`, not during gameplay. This avoids janky audio during play.
5. **Volume too loud by default** — Players on public transit will immediately close the tab. Default to 70% and respect the mute toggle.
6. **Forgetting to normalise levels** — If the slam sound is recorded at twice the volume of the chime, mixing sounds awful. Normalise all sounds to peak at -3 dBFS.
7. **Sounds on every frame** — A bug where sound triggers every frame (60 times/second) instead of once per event will blast the player's speakers. Gate triggers with a flag.

---

## Checklists

### SFX Implementation
- [ ] All 8 sounds from the palette are implemented procedurally
- [ ] Each sound triggers at the correct game event
- [ ] Sounds play within 50 ms of trigger
- [ ] No sound exceeds its specified duration
- [ ] Procedural sounds match their recipe (frequency, waveform, duration)
- [ ] No .wav files or external audio assets in the project

### Mixing & Loudness
- [ ] Master volume gain node exists and defaults to 0.7
- [ ] Relative volumes match the loudness table
- [ ] No clipping (all sounds peak ≤ -3 dBFS)
- [ ] Layered sounds don't exceed 3 within a 200 ms window
- [ ] Correct stagger timing for multi-sound events

### Mobile & Mute
- [ ] AudioContext resumes on first pointerdown
- [ ] Game works silently if audio unlock fails
- [ ] Mute toggle sets master gain to 0.0
- [ ] Unmute restores previous volume
- [ ] Audio preferences persist in localStorage
- [ ] "Tap to enable sound" tooltip appears when audio is suspended

---

## Mini Examples

### Sound trigger flow

```js
// In AttemptScene.js — correct answer
onCorrectSmash(house) {
  this.audio.play('tentacle_slam');
  setTimeout(() => this.audio.play('wood_crack'), 100);
  setTimeout(() => this.audio.play('success_chime'), 150);
}

// Wrong answer
onWrongSmash(house) {
  this.audio.play('tentacle_slam');
  setTimeout(() => this.audio.play('error_buzzer'), 200);
}
```

### Volume management

```js
// Audio module
setVolume(v) {
  this.volume = Math.max(0, Math.min(1, v));
  this.masterGain.gain.value = this.volume;
  save('kraken_audioPrefs', { muted: this.volume === 0, volume: this.volume });
}

toggleMute() {
  if (this.masterGain.gain.value > 0) {
    this.prevVolume = this.masterGain.gain.value;
    this.setVolume(0);
  } else {
    this.setVolume(this.prevVolume || 0.7);
  }
}
```
