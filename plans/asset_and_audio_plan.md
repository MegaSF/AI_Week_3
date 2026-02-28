# Plan: Assets & Audio

> How to source, organise, and integrate all visual and audio assets.

---

## 1. Visual Assets

### 1.1 Source: 8bitcn.com

- Browse **www.8bitcn.com** for pixel-art assets matching:
  - **Kraken / sea monster** sprite sheet (idle, attack, recover frames).
  - **Houses / buildings** — at least 3 variants (wood hut, stone cottage, tower).
  - **Ocean / shore** background tiles.
  - **UI elements** — buttons, panels, icons.
  - **Effects** — explosion puffs, debris, sparkles.
- Check each asset's licence. If CC0 / MIT → use directly. If attribution-required → add to `CREDITS.md`. If non-free → create placeholder and note in issue tracker.

### 1.2 Fallback / Placeholder Art

For rapid prototyping before real assets are ready:

| Entity | Placeholder |
|--------|-------------|
| Kraken | Green circle + label "K" |
| House | Brown rect + label "H1", "H2"… |
| Background | Solid blue (#1a3a5c) |
| Highlight | Yellow pulsing border |
| Smash FX | Red expanding circle |

### 1.3 Sprite Sheet Conventions

- Max sheet size: **512 × 512 px** (GPU-friendly).
- Frame size: consistent per entity (e.g., 64 × 64 for houses, 128 × 128 for Kraken).
- Naming: `kraken-idle.png`, `kraken-smash.png`, `house-wood-intact.png`, etc.
- Store in `assets/sprites/`.

### 1.4 Asset Manifest

Create `src/assets-manifest.json`:

```json
{
  "sprites": {
    "kraken-idle": "assets/sprites/kraken-idle.png",
    "kraken-smash": "assets/sprites/kraken-smash.png",
    "house-wood": "assets/sprites/house-wood.png",
    "house-stone": "assets/sprites/house-stone.png",
    "house-tower": "assets/sprites/house-tower.png"
  },
  "tiles": {
    "ocean": "assets/tiles/ocean.png",
    "shore": "assets/tiles/shore.png"
  },
  "ui": {
    "btn-start": "assets/ui/btn-start.png",
    "panel": "assets/ui/panel.png"
  }
}
```

### 1.5 Loading Strategy

1. On game boot, `AssetLoader.load(manifest)` fires `Promise.all` of `Image` loads.
2. Each loaded image stored in `Map<name, HTMLImageElement>`.
3. On failure: log warning, substitute a coloured rect of same dimensions.
4. Show a simple loading bar (fraction of loaded / total).

---

## 2. Audio Assets

### 2.1 Approach: Hybrid

| Method | Use case |
|--------|----------|
| **Web Audio API (procedural)** | Short SFX: chime, buzzer, tentacle slam. Zero file-size overhead. |
| **Tiny .wav files** | Complex sounds hard to synthesize: wood crack, splash. Keep < 20 KB each. |

### 2.2 SFX Inventory

| # | Sound | File / Procedural | Trigger | Duration |
|---|-------|--------------------|---------|----------|
| 1 | Splash | `audio/sfx/splash.wav` | Kraken appears, level start | 0.4 s |
| 2 | Tentacle slam | Procedural (sine sweep + noise) | Smash animation | 0.3 s |
| 3 | Wood crack | `audio/sfx/wood-crack.wav` | House takes damage | 0.2 s |
| 4 | Success chime | Procedural (C5→E5 sine) | Correct answer | 0.3 s |
| 5 | Error buzzer | Procedural (200 Hz square) | Wrong answer | 0.4 s |
| 6 | UI click | Procedural (short tick) | Button press | 0.05 s |

### 2.3 File Storage

```
audio/
├── sfx/
│   ├── splash.wav
│   └── wood-crack.wav
└── music/          # optional
    └── ocean-ambient.ogg
```

### 2.4 Procedural SFX Recipes

```js
// Success chime — two quick sine tones
function playChime(ctx) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(523, ctx.currentTime);       // C5
  osc.frequency.setValueAtTime(659, ctx.currentTime + 0.15); // E5
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  osc.connect(gain).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + 0.3);
}
```

### 2.5 Mobile Audio Unlock

```js
function unlockAudio(audioCtx) {
  const unlock = () => {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    document.removeEventListener('pointerdown', unlock);
    document.removeEventListener('touchstart', unlock);
  };
  document.addEventListener('pointerdown', unlock, { once: true });
  document.addEventListener('touchstart', unlock, { once: true });
}
```

### 2.6 Volume & Mute

- Global `GainNode` between all sources and `ctx.destination`.
- Mute button sets gain to 0; unmute restores previous value.
- Volume slider maps 0–100 → gain 0.0–1.0.
- Persist `{ muted, volume }` in `localStorage` key `kraken_audioPrefs`.

---

## 3. Attribution Workflow

1. For **every** asset used, record in `CREDITS.md`:
   - Asset name / description
   - Source URL
   - Author / creator
   - Licence type
   - Any modifications made
2. Review before each release.
3. Template:

```markdown
# CREDITS

## Visual Assets
| Asset | Source | Author | Licence | Notes |
|-------|--------|--------|---------|-------|
| Kraken sprite | 8bitcn.com/... | ... | CC-BY-4.0 | Recoloured tentacles |

## Audio
| Sound | Source | Author | Licence | Notes |
|-------|--------|--------|---------|-------|
| splash.wav | freesound.org/... | ... | CC0 | Trimmed to 0.4s |
```
