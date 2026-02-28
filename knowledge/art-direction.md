---
connects_to:
  - ../plans/architecture.md
purpose: "Define pixel art integration, asset naming, sprite sheet conventions, animation principles, and 8bitcn.com attribution for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Art Direction Knowledge

## Summary

Kraken Memory-Smash uses a **pixel-art visual style** with assets sourced primarily from [8bitcn.com](https://www.8bitcn.com). This file defines how to find, prepare, name, organise, and render pixel-art assets within the Canvas 2D rendering pipeline. It also establishes animation principles, sprite sheet conventions, and the attribution workflow required for third-party art.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §4 Rendering Approach | Sprite sheet format, frame definitions, Canvas 2D draw calls |
| §6 Entities & Components | Visual representation of Kraken, House, and Effect entities |
| §11 Performance Considerations | Asset size budgets, sprite sheet constraints, compression |
| §14 Legal / Attribution | 8bitcn.com integration workflow, licence verification, CREDITS.md |

---

## Guidelines

### Visual Style

- **Art style**: Chunky pixel art, 16×16 or 32×32 base tile size, scaled up.
- **Colour palette**: Ocean blues, warm wood tones, bright highlight yellow/green, red for errors. Limit to ~32 colours for cohesion.
- **Mood**: Playful, cartoonish, slightly silly. The Kraken is cute, not scary.
- **Consistency**: All sprites should share the same pixel density (pixels per unit). Don't mix 8×8 tiles with 64×64 tiles at the same visual scale.

### 8bitcn.com Asset Integration

[8bitcn.com](https://www.8bitcn.com) is a pixel-art resource site. Integration workflow:

1. **Browse** the site for assets matching the needed entity (Kraken, houses, ocean, UI elements).
2. **Verify licence** before downloading. Only use assets with clear licences (CC0, CC-BY, MIT, or explicitly free for use).
3. **Download** the asset files (typically PNG sprite sheets).
4. **Record attribution** immediately in `CREDITS.md` (see legal-attribution.md).
5. **Rename** the file to match the project naming convention (see below).
6. **Resize/modify** as needed (record modifications in CREDITS.md).
7. **Place** in the correct `assets/` subdirectory.

**If no suitable asset exists on 8bitcn.com**, create a placeholder (magenta rectangle) and document it as a TODO.

### Asset Naming Convention

```
assets/
├── sprites/
│   ├── kraken-idle.png        # Single entity, single state
│   ├── kraken-sheet.png       # Entity sprite sheet (all states)
│   ├── house-intact.png       # House at damage level 0
│   ├── house-cracked.png      # House at damage level 1
│   ├── house-smashed.png      # House at damage level 2
│   └── house-sheet.png        # All house states in one sheet
├── tiles/
│   ├── ocean-bg.png           # Tiling ocean background
│   ├── sand-tile.png          # Ground tile
│   └── cloud-01.png           # Cloud sprite for distractors
├── ui/
│   ├── btn-start.png          # Start button
│   ├── btn-next.png           # Next level button
│   ├── icon-mute.png          # Mute icon
│   ├── icon-unmute.png        # Unmute icon
│   ├── arrow-highlight.png    # Arrow indicator for Show Phase
│   └── logo.png               # Game title logo
└── effects/
    ├── particle-wood.png      # Wood splinter particle
    ├── particle-splash.png    # Water splash particle
    └── highlight-ring.png     # Pulsing highlight ring
```

**Naming rules:**
- Lowercase, kebab-case.
- Format: `entity-state.png` or `entity-sheet.png`.
- No spaces, no uppercase, no special characters.
- Sprite sheets suffixed with `-sheet`.

### Sprite Sheet Conventions

- **Maximum size**: 512 × 512 px per sheet (as specified in architecture.md §11).
- **Frame size**: Consistent within a sheet (e.g., all frames 128 × 128).
- **Layout**: Horizontal strips for animation sequences, vertical strips for states.
- **Padding**: 1 px transparent padding between frames to prevent bleeding at edges.
- **Format**: PNG with transparency (24-bit + alpha).

#### Sprite Map Definition

```js
// In a dedicated sprite-map file or constants
export const SPRITE_MAPS = {
  kraken: {
    sheet: 'kraken-sheet',    // key in AssetLoader cache
    frameW: 128,
    frameH: 128,
    animations: {
      idle:     { row: 0, frames: 2, fps: 4 },
      aiming:   { row: 1, frames: 3, fps: 8 },
      smashing: { row: 2, frames: 4, fps: 12 },
      recover:  { row: 3, frames: 2, fps: 6 },
    },
  },
  house: {
    sheet: 'house-sheet',
    frameW: 64,
    frameH: 64,
    states: {
      intact:   { col: 0 },
      cracked:  { col: 1 },
      smashed:  { col: 2 },
    },
  },
};
```

### Animation Principles

1. **Idle animations**: 2–4 frames, slow (3–5 fps). The Kraken bobs gently; houses have no idle animation (static).
2. **Action animations**: 3–6 frames, fast (8–15 fps). Kraken smash is snappy and impactful.
3. **Anticipation**: Before a big movement, add a small "wind-up" frame (Kraken pulls back before slamming).
4. **Squash and stretch**: Kraken body squishes on impact, stretches during swing.
5. **Settle**: After impact, 1–2 frames of settling back to idle position.
6. **Particle effects**: 4–8 small sprites (wood splinters, water drops) launched from impact point with random velocity and gravity.

### Highlight Rendering

During Show Phase, target houses are highlighted:

- **Ring**: Bright yellow/gold pulsing ring around the house (sine wave alpha: 0.5 → 1.0 → 0.5).
- **Arrow**: Animated downward-pointing arrow above the house, bobbing up and down.
- **Glow**: Optional outer glow via `ctx.shadowColor` + `ctx.shadowBlur` (test performance first).

### Colour Constants

```js
export const COLORS = {
  ocean:      '#1a3c5e',
  sand:       '#c4a35a',
  highlight:  '#ffd700',  // Show Phase highlight
  correct:    '#44cc44',  // Correct answer flash
  incorrect:  '#cc4444',  // Wrong answer flash
  textLight:  '#ffffff',
  textDark:   '#1a1a2e',
  hudBg:      'rgba(0, 0, 0, 0.5)',
};
```

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Rendering engine | Canvas 2D | Pixel-perfect; no layout reflows; simple draw loop |
| Sprite sheet max size | 512 × 512 px | Fits in GPU texture; fast to load |
| Base tile size | 32 × 32 px (scaled 2–4×) | Good pixel density for the art style |
| Animation fps | 4 fps (idle), 12 fps (action) | Pixel art looks best at low frame rates |
| Image format | PNG with alpha | Lossless; supports transparency |
| Compression | `optipng` or `pngquant` | Reduces file size without quality loss |
| Fallback for missing art | Magenta rectangle | Highly visible "missing asset" indicator |
| Asset source | 8bitcn.com (primary), placeholders if unavailable | External art for quality; placeholders for development speed |

---

## Pitfalls

1. **Mixing pixel densities** — A 16×16 Kraken next to a 64×64 house looks inconsistent. Define a canonical pixel scale and stick to it.
2. **Blurry scaling** — Without `image-rendering: pixelated` on the canvas, the browser applies bilinear filtering which blurs pixel art. Set this CSS property.
3. **Sprite sheet bleeding** — Without 1 px padding between frames, adjacent frames bleed into the current frame at non-integer scale factors. Always add padding.
4. **Oversized assets** — A single 1024×1024 sprite sheet can cause frame drops on low-end mobile GPUs. Stay within the 512×512 budget.
5. **Forgetting attribution** — Every asset from 8bitcn.com must be recorded in CREDITS.md *before* committing it to the repo. It's much harder to trace sources after the fact.
6. **Animating at 60 fps** — Pixel art animations at 60 fps look too smooth and lose their charm. Use a frame timer to animate at the target fps per animation.
7. **Hardcoded frame positions** — If sprite sheet layout changes, all code breaks. Use a sprite map object (see above) that's updated in one place.

---

## Checklists

### Asset Pipeline Setup
- [ ] `assets/sprites/`, `assets/tiles/`, `assets/ui/`, `assets/effects/` directories exist
- [ ] Asset manifest JSON or JS file created with all asset paths
- [ ] AssetLoader handles missing assets with magenta fallback
- [ ] `image-rendering: pixelated` set on canvas element CSS
- [ ] All PNG files compressed with `optipng` or equivalent

### Per-Asset Checklist (run for each new asset)
- [ ] Source and licence verified (CC0, CC-BY, MIT, or explicit free-use)
- [ ] Attribution recorded in CREDITS.md with source URL, author, licence, modifications
- [ ] File renamed to project naming convention (lowercase, kebab-case)
- [ ] Placed in correct `assets/` subdirectory
- [ ] Frame dimensions are consistent with other sprites at the same scale
- [ ] 1 px transparent padding between sprite sheet frames
- [ ] Total sprite sheet size ≤ 512 × 512 px
- [ ] Asset key added to asset manifest / sprite map

### Animation Verification
- [ ] Kraken has idle, aiming, smashing, and recovering animations
- [ ] House has intact, cracked, and smashed visual states
- [ ] Idle animations play at 3–5 fps
- [ ] Action animations play at 8–15 fps
- [ ] Smash animation has anticipation frame (wind-up)
- [ ] Particle effects launch from correct position with random spread
- [ ] Highlight ring pulses visibly during Show Phase

### Rendering Verification
- [ ] All sprites draw at integer positions (no subpixel rendering)
- [ ] Canvas context uses `imageSmoothingEnabled = false`
- [ ] Sprites render crisply at all supported screen sizes
- [ ] Screen shake translates the canvas context (not individual sprites)
- [ ] Background tiles render without visible seams

---

## Mini Examples

### Drawing an animated sprite

```js
function drawAnimatedSprite(ctx, sheet, spriteMap, animName, timer) {
  const anim = spriteMap.animations[animName];
  const frameDuration = 1000 / anim.fps;
  const frameIndex = Math.floor(timer / frameDuration) % anim.frames;

  const sx = frameIndex * spriteMap.frameW;
  const sy = anim.row * spriteMap.frameH;

  ctx.drawImage(
    sheet,
    sx, sy, spriteMap.frameW, spriteMap.frameH, // source
    entity.x, entity.y, spriteMap.frameW * scale, spriteMap.frameH * scale // dest
  );
}
```

### Pulsing highlight ring

```js
function drawHighlight(ctx, house, time) {
  const alpha = 0.5 + 0.5 * Math.sin(time * 0.005); // pulse
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = COLORS.highlight;
  ctx.lineWidth = 4;
  ctx.strokeRect(
    house.x - 4, house.y - 4,
    house.w + 8, house.h + 8
  );
  ctx.restore();
}
```

### Asset manifest

```js
export const ASSET_MANIFEST = {
  'kraken-sheet':      '/assets/sprites/kraken-sheet.png',
  'house-sheet':       '/assets/sprites/house-sheet.png',
  'ocean-bg':          '/assets/tiles/ocean-bg.png',
  'particle-wood':     '/assets/effects/particle-wood.png',
  'particle-splash':   '/assets/effects/particle-splash.png',
  'arrow-highlight':   '/assets/ui/arrow-highlight.png',
  'icon-mute':         '/assets/ui/icon-mute.png',
  'icon-unmute':       '/assets/ui/icon-unmute.png',
  'logo':              '/assets/ui/logo.png',
};
```
