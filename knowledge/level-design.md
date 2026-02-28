---
connects_to:
  - ../plans/architecture.md
purpose: "Define level progression, house layouts, pacing, sequence clarity, and replayability for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Level Design Knowledge

## Summary

This file defines how levels are structured, how difficulty scales, how houses are laid out on the canvas, and how pacing keeps the player engaged. It translates the difficulty table in `architecture.md` §2 and the sequence generation logic in §7 into actionable design rules with clear rationale for every parameter.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §2 User Experience — Difficulty Progression | Expands the difficulty table into design rationale and layout rules |
| §6 Entities & Components — House | Defines spatial layout, hit-box sizing, and visual differentiation |
| §7 Memory-Game Logic | Provides design rules for sequence generation, show pacing, and attempt flow |

---

## Guidelines

### Level Progression Model

Levels progress along four independent axes. Only **one axis** should increase per level to prevent difficulty spikes:

| Axis | Description | Range |
|------|-------------|-------|
| **House count** | Number of houses on screen | 3 → 6 |
| **Sequence length** | Number of houses to memorise | 1 → 5 |
| **Show time** | Duration each target is highlighted | 1500 ms → 800 ms |
| **Distractors** | Visual noise during Attempt Phase | None → wobble → colour shift → clouds |

### Canonical Difficulty Table

| Level | Houses | Seq Len | Show Time | Distractors | Design Intent |
|-------|--------|---------|-----------|-------------|---------------|
| 1 | 3 | 1 | 1500 ms | None | Tutorial — learn the mechanic |
| 2 | 3 | 2 | 1500 ms | None | Introduce sequence memory |
| 3 | 4 | 3 | 1200 ms | None | More targets, faster pace |
| 4 | 5 | 3 | 1000 ms | Wobble | Spatial complexity + noise |
| 5 | 5 | 4 | 1000 ms | Colour shift | Longer sequence under pressure |
| 6+ | 6 | 5 | 800 ms | Clouds/waves | Mastery level — all axes high |

### House Layout Rules

Houses must be laid out so they are **visually distinct** and **easily tappable on mobile**.

#### Layout Algorithm

```
┌─────────────────────────────────────────┐
│                 OCEAN                     │
│                                           │
│          ┌───┐    ┌───┐    ┌───┐         │  ← Row 1 (3 houses)
│          │ 0 │    │ 1 │    │ 2 │         │
│          └───┘    └───┘    └───┘         │
│                                           │
│     ┌───┐    ┌───┐    ┌───┐              │  ← Row 2 (3 houses, offset)
│     │ 3 │    │ 4 │    │ 5 │              │
│     └───┘    └───┘    └───┘              │
│                                           │
│           🐙 KRAKEN 🐙                   │
└─────────────────────────────────────────┘
```

- **3 houses**: single centered row.
- **4 houses**: 2 rows — 2 top, 2 bottom (staggered).
- **5 houses**: 2 rows — 3 top, 2 bottom (staggered).
- **6 houses**: 2 rows — 3 top, 3 bottom (staggered).
- Minimum spacing between houses: **20% of house width** (prevents mis-taps).
- Houses occupy the **top 60%** of the canvas; Kraken occupies the **bottom 30%**.
- **10% vertical margin** at top for UI elements (score, level indicator).

#### Responsive Positioning

```js
function layoutHouses(count, canvasW, canvasH) {
  const rows = count <= 3 ? 1 : 2;
  const perRow = Math.ceil(count / rows);
  const houseSize = Math.min(canvasW / (perRow + 1), canvasH * 0.2);
  const gap = houseSize * 0.3;
  const houses = [];

  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const rowCount = row === 0 ? perRow : count - perRow;
    const rowWidth = rowCount * houseSize + (rowCount - 1) * gap;
    const startX = (canvasW - rowWidth) / 2;
    const x = startX + col * (houseSize + gap);
    const y = canvasH * 0.15 + row * (houseSize + gap);
    houses.push({ id: i, x, y, w: houseSize, h: houseSize });
  }
  return houses;
}
```

### Show Phase Pacing

1. **Pre-show pause**: 500 ms after LevelIntro fades — gives the player time to scan the layout.
2. **Target highlight**: `showTimeMs` per target — pulsing yellow border + upward arrow indicator.
3. **Inter-target gap**: 300 ms — enough to perceive the transition, not enough to get bored.
4. **Post-show pause**: 400 ms before Attempt Phase — gives player a beat to prepare.
5. **Total show duration**: `500 + sequenceLength × (showTimeMs + 300) + 400` ms.

### Attempt Phase Pacing

- No time limit on individual clicks (memory, not reflex).
- Kraken aim + smash animation: ~600 ms total (200 ms aim, 200 ms smash, 200 ms recover).
- Input is **blocked** during Kraken animation (prevents double-tap issues).
- After all correct: 500 ms pause → LevelComplete transition.
- After fail: 300 ms pause → show correct answer for 1000 ms → Result transition.

### Distractors (Level 4+)

| Type | Level | Effect | Implementation |
|------|-------|--------|----------------|
| Wobble | 4 | Non-target houses gently sway | Sine-based x offset: `Math.sin(time * 3) * 4` pixels |
| Colour shift | 5 | Non-target houses cycle hue slightly | Overlay with 10% opacity, hue rotates |
| Moving clouds | 6+ | Clouds drift across house area | Parallax sprites, z-order behind houses |

Distractors must **never obscure the target highlight**. They operate on non-target houses only during the Attempt Phase.

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Layout pattern | Grid rows, centered, staggered | Clean and readable on all screen sizes |
| House size | Responsive, max 20% of canvas height | Large enough to tap on mobile; fits 6 on screen |
| Min touch target | 48 × 48 CSS px (after scaling) | Google's minimum for mobile touch targets |
| Show time floor | 800 ms | Below this, recall becomes reaction-speed, not memory |
| Time limit on attempt | None | This is a memory game, not a speed game |
| Distractor intensity | Subtle (small amplitude, low opacity) | Should distract peripheral vision, not obscure targets |
| Level progression | Always forward (no branching) | Simple, linear progression keeps scope small |

---

## Pitfalls

1. **Houses too close together** — On mobile, players will tap the wrong house accidentally. Enforce minimum gap ≥ 20% of house width.
2. **Layout changes between levels** — If house positions shift dramatically between levels 3 and 4 (when count increases), players lose spatial memory. Transition smoothly: keep existing house positions, add new ones.
3. **Show phase too fast** — If `showTimeMs` drops below 800 ms, most players can't form the memory. The difficulty should come from sequence *length*, not sequence *speed*.
4. **Distractors too strong** — If wobble amplitude or colour shift intensity is too high, it feels unfair. Keep effects subtle — they should be noticeable but not frustrating.
5. **No pre-show pause** — If the Show Phase starts the instant LevelIntro fades, the player hasn't had time to locate the houses. Always include a 500 ms settle-in pause.
6. **Sequence allows immediate repeats** — If house 3 can follow house 3, the player sees one long highlight instead of two. The sequence generator must prevent this (already enforced in `architecture.md` §7).

---

## Checklists

### Level Layout Verification
- [ ] 3-house layout is centered and evenly spaced
- [ ] 4-house layout uses staggered 2×2 grid
- [ ] 5-house layout uses 3+2 staggered rows
- [ ] 6-house layout uses 3+3 staggered rows
- [ ] All houses have hit-boxes ≥ 48×48 CSS px on mobile
- [ ] Minimum gap between houses is ≥ 20% of house width
- [ ] Houses fit within top 60% of canvas
- [ ] Layout recalculates on canvas resize

### Difficulty Progression Verification
- [ ] Level 1 is completable by a first-time player in under 10 seconds
- [ ] Only one difficulty axis increases per level
- [ ] Show time never drops below 800 ms
- [ ] Sequence length never exceeds 5
- [ ] House count never exceeds 6
- [ ] `getDifficultyConfig()` output matches the canonical table above

### Pacing Verification
- [ ] Pre-show pause of 500 ms before first highlight
- [ ] Inter-target gap of 300 ms between highlights
- [ ] Post-show pause of 400 ms before Attempt Phase
- [ ] Kraken animation blocks input during its 600 ms duration
- [ ] No dead time > 1000 ms between player actions

### Distractor Verification
- [ ] Wobble amplitude ≤ 4 px
- [ ] Colour shift opacity ≤ 10%
- [ ] Distractors only appear on non-target houses
- [ ] Distractors never obscure the target highlight
- [ ] Distractors only active during Attempt Phase (not Show Phase)

---

## Mini Examples

### Difficulty config function

```js
export function getDifficultyConfig(level) {
  const config = {
    houseCount:     Math.min(3 + Math.floor(level / 2), 6),
    sequenceLength: Math.min(1 + level, 5),
    showTimeMs:     Math.max(1500 - (level - 1) * 150, 800),
    distractors:    level >= 4,
  };
  return config;
}
```

### Sequence validation (unit test)

```js
import { generateSequence } from '../src/logic/sequence.js';

test('no immediate repeats in sequence', () => {
  for (let trial = 0; trial < 100; trial++) {
    const seq = generateSequence(5, 6);
    for (let i = 1; i < seq.length; i++) {
      expect(seq[i]).not.toBe(seq[i - 1]);
    }
  }
});

test('all values in range', () => {
  const seq = generateSequence(5, 6);
  seq.forEach(id => {
    expect(id).toBeGreaterThanOrEqual(0);
    expect(id).toBeLessThan(6);
  });
});
```

### Smooth layout transition (conceptual)

```js
// When house count increases from N to N+1,
// keep first N houses in same positions and add the new one
function transitionLayout(prevHouses, newCount, canvasW, canvasH) {
  const newLayout = layoutHouses(newCount, canvasW, canvasH);
  // Animate existing houses to new positions over 300ms
  // New house fades in at its position
  return newLayout;
}
```
