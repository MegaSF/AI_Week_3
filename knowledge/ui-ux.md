---
connects_to:
  - ../plans/architecture.md
purpose: "Define mobile-first layout, touch targets, readability, onboarding flow, and accessibility for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# UI/UX Knowledge

## Summary

This file defines the user interface and user experience principles for Kraken Memory-Smash. The game targets both mobile and desktop players, so **mobile-first design** is the default. All UI decisions prioritise clarity, responsiveness, and accessibility while staying true to the pixel-art aesthetic.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §2 User Experience | Expands game states into UI layouts, transitions, and onboarding flow |
| §8 Input Handling | Defines touch target sizes, keyboard navigation, and focus management |
| §10 Data & Persistence | UI for score display, mute toggle, and settings storage |
| §11 Performance Considerations | Canvas scaling strategy and responsive layout constraints |

---

## Guidelines

### Mobile-First Layout

The game canvas is the primary UI element. All overlays (menus, results, intros) are rendered **on the canvas**, not as DOM elements layered on top.

#### Canvas Sizing Strategy

```
Logical resolution:  480 × 720 (portrait, 2:3 ratio)
Scale to fit:        CSS width/height = 100vw / 100vh, maintaining aspect ratio
Pixel scaling:       image-rendering: pixelated; crisp-edges
```

- The canvas always maintains a **2:3 portrait aspect ratio**.
- On wide screens (desktop), the canvas is centred with dark margins (pillarboxed).
- On tall screens (narrow mobile), the canvas fills the width and is vertically centred.
- Integer scale factors preferred to keep pixel art crisp: `Math.floor(screenWidth / 480)`.

#### Screen Regions

```
┌─────────────────────────────────────┐
│ TOP BAR (10%)                        │
│ Score | Level | Mute 🔊             │
├─────────────────────────────────────┤
│                                      │
│ GAME AREA (60%)                      │
│ Houses, effects, highlights          │
│                                      │
├─────────────────────────────────────┤
│ KRAKEN ZONE (25%)                    │
│ Kraken entity + tentacles            │
├─────────────────────────────────────┤
│ BOTTOM BAR (5%)                      │
│ Phase indicator / hint text          │
└─────────────────────────────────────┘
```

### Touch Targets

All interactive elements must meet minimum touch target sizes:

| Element | Minimum Size | Recommended Size |
|---------|-------------|-----------------|
| House hit-box | 48 × 48 CSS px | 64 × 64 CSS px |
| Menu button | 48 × 48 CSS px | 200 × 60 CSS px |
| Mute toggle | 44 × 44 CSS px | 48 × 48 CSS px |
| Close / back | 44 × 44 CSS px | 48 × 48 CSS px |

- Hit-boxes may be larger than the visual sprite (invisible padding is fine).
- Minimum spacing between adjacent touch targets: 8 CSS px.

### Readability

- **Font**: pixel-art style (e.g., "Press Start 2P" from Google Fonts) for headings and scores.
- **Fallback font**: `monospace` (available everywhere).
- **Minimum font size**: 16 CSS px for body text, 24 CSS px for scores/headings.
- **Contrast**: All text meets WCAG AA (4.5:1 contrast ratio against background).
- **Text rendering**: `ctx.font` with pixel-aligned sizes; no subpixel rendering.

### Onboarding Flow

First-time players see a brief tutorial overlay on Level 1:

1. **Step 1** (before Show Phase): "Watch the highlighted houses!" — arrow points to house area.
2. **Step 2** (before Attempt Phase): "Now tap them in order!" — arrow points to houses.
3. **Step 3** (after first correct answer): "Great! The Kraken remembered!" — disappears.

- Tutorial only appears on the **first ever play** (tracked via `localStorage` flag `kraken_tutorialSeen`).
- Each step is a simple canvas-rendered overlay with text + arrow, dismissed by tap or after 3 seconds.
- Tutorial can be skipped by tapping anywhere during Step 1.

### Menu Screen Layout

```
┌─────────────────────────────────────┐
│                                      │
│        🐙 KRAKEN MEMORY-SMASH       │
│            [pixel art logo]          │
│                                      │
│          ┌──────────────┐            │
│          │    START      │            │
│          └──────────────┘            │
│                                      │
│          Best Score: 1250            │
│                                      │
│     🔊 Sound    |    ❓ Credits      │
│                                      │
└─────────────────────────────────────┘
```

### In-Game HUD

The HUD is minimal and always visible during Show and Attempt phases:

- **Top-left**: Score (e.g., "Score: 450")
- **Top-centre**: Level indicator (e.g., "Level 3")
- **Top-right**: Mute toggle icon (speaker with slash when muted)
- **Bottom-centre**: Phase text (e.g., "Watch carefully…" or "Your turn!")

### Transitions

- Scene transitions use a **quick fade** (200 ms fade to black, 200 ms fade in).
- No complex transitions — keep it fast and snappy.
- Level Intro overlay slides in from top over 300 ms.

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| UI rendering | On-canvas (not DOM overlays) | Consistent pixel art aesthetic; no z-index issues |
| Logical resolution | 480 × 720 | Good pixel density for pixel art; fits mobile portrait |
| Aspect ratio | 2:3 portrait | Optimised for phone screens (most common game device) |
| Pixel scaling | Integer scale, `image-rendering: pixelated` | Keeps pixel art crisp |
| Font | Press Start 2P (Google Fonts) | Matches pixel art aesthetic |
| Tutorial | First-play only, 3 steps, skippable | Teaches without annoying returning players |
| Mute toggle | Top-right corner, always visible | Accessible without pausing |
| Orientation lock | None (works in both, designed for portrait) | Don't restrict the player |

---

## Pitfalls

1. **DOM overlays on canvas** — Mixing DOM elements over a canvas causes layering headaches, inconsistent styling with pixel art, and mobile keyboard issues. Render everything on canvas.
2. **Subpixel font rendering** — If font sizes don't align to pixel grid, text looks blurry on canvas. Always use integer font sizes and integer positions.
3. **Touch targets too small** — Pixel art houses might be visually small. The hit-box must be padded beyond the sprite bounds to reach 48px minimum.
4. **No orientation handling** — If the player rotates their phone to landscape, the game area becomes tiny. Recalculate layout on resize, or show a "please rotate" message.
5. **Tutorial blocks experienced players** — If the tutorial appears every time, it's annoying. Gate it with a localStorage flag.
6. **No focus indicator for keyboard** — If a keyboard user can navigate houses but there's no visible focus ring, they can't tell where they are. Add a high-contrast highlight ring.
7. **Score hard to read against background** — Canvas text without a backdrop gets lost. Add a semi-transparent dark bar behind HUD text.

---

## Checklists

### Layout Verification
- [ ] Canvas maintains 2:3 aspect ratio at all screen sizes
- [ ] Pillarboxing appears on wide screens (no stretching)
- [ ] Integer scale factor produces crisp pixel art
- [ ] `image-rendering: pixelated` is set on canvas CSS
- [ ] Screen regions (top bar, game area, kraken zone, bottom bar) are proportionally correct
- [ ] HUD is readable against all game backgrounds

### Touch & Input Verification
- [ ] All house hit-boxes are ≥ 48 × 48 CSS px
- [ ] Menu buttons are ≥ 48 × 48 CSS px
- [ ] Mute toggle is ≥ 44 × 44 CSS px
- [ ] Spacing between adjacent touch targets ≥ 8 CSS px
- [ ] Keyboard navigation works (arrow keys + Enter)
- [ ] Visible focus ring on keyboard-focused elements
- [ ] Escape returns to menu from any scene

### Accessibility Verification
- [ ] Canvas has `role="application"` attribute
- [ ] Canvas has descriptive `aria-label`
- [ ] Hidden `aria-live="polite"` region announces state changes
- [ ] All text meets WCAG AA contrast (4.5:1)
- [ ] Font size ≥ 16 CSS px for body, ≥ 24 CSS px for headings
- [ ] Game is playable without sound (visual feedback is sufficient)

### Onboarding Verification
- [ ] Tutorial appears on first play only
- [ ] Tutorial has 3 clear steps with visual indicators
- [ ] Tutorial is skippable by tapping
- [ ] Tutorial does not appear on subsequent visits
- [ ] `kraken_tutorialSeen` flag persists in localStorage

---

## Mini Examples

### Canvas sizing and scaling

```js
function resizeCanvas(canvas) {
  const targetW = 480;
  const targetH = 720;
  const ratio = targetW / targetH;

  let w = window.innerWidth;
  let h = window.innerHeight;

  if (w / h > ratio) {
    // Screen is wider than target — pillarbox
    w = Math.floor(h * ratio);
  } else {
    // Screen is taller — letterbox
    h = Math.floor(w / ratio);
  }

  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.width = targetW;
  canvas.height = targetH;
}

window.addEventListener('resize', () => resizeCanvas(canvas));
```

### HUD rendering

```js
function drawHUD(ctx, score, level, muted) {
  // Semi-transparent backdrop
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(0, 0, 480, 48);

  ctx.fillStyle = '#ffffff';
  ctx.font = '16px "Press Start 2P", monospace';
  ctx.textBaseline = 'middle';

  // Score (left)
  ctx.textAlign = 'left';
  ctx.fillText(`Score: ${score}`, 12, 24);

  // Level (centre)
  ctx.textAlign = 'center';
  ctx.fillText(`Level ${level}`, 240, 24);

  // Mute icon (right) — draw speaker sprite or text
  ctx.textAlign = 'right';
  ctx.fillText(muted ? '🔇' : '🔊', 468, 24);
}
```

### Accessibility live region

```html
<!-- In index.html, hidden but announced by screen readers -->
<div id="game-announcer" aria-live="polite" aria-atomic="true"
     style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;">
</div>
```

```js
// In scene transitions
function announce(message) {
  document.getElementById('game-announcer').textContent = message;
}

// Usage
announce('Level 3 — Remember 3 houses!');
announce('Correct! 2 of 3.');
announce('Wrong answer. The correct house was number 4.');
```
