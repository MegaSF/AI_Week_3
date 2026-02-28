# Plan: Build the Kraken Memory-Smash Game

> Step-by-step implementation roadmap, from scaffolding to polish.

---

## Phase 0 — Project Scaffolding (Day 1)

| Step | Task | Output |
|------|------|--------|
| 0.1 | `npm init -y` | `package.json` |
| 0.2 | Install dev deps: `vite`, `eslint`, `prettier` | `node_modules/`, config files |
| 0.3 | Create folder structure (see below) | Skeleton dirs |
| 0.4 | Add npm scripts: `dev`, `build`, `lint`, `format` | Updated `package.json` |
| 0.5 | Create `index.html` entry point with `<canvas>` | Loads `src/main.js` |
| 0.6 | Verify `npm run dev` serves blank canvas | ✅ Dev server works |

### Folder Structure

```
kraken-memory-smash/
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.js            # Entry — boots Game
│   ├── game.js            # Game class (loop, scene management)
│   ├── scenes/
│   │   ├── MenuScene.js
│   │   ├── ShowScene.js
│   │   ├── AttemptScene.js
│   │   └── ResultScene.js
│   ├── entities/
│   │   ├── Kraken.js
│   │   ├── House.js
│   │   └── Effect.js
│   ├── systems/
│   │   ├── Renderer.js
│   │   ├── Input.js
│   │   ├── Audio.js
│   │   └── AssetLoader.js
│   ├── logic/
│   │   ├── sequence.js     # Target selection algorithm
│   │   ├── difficulty.js   # Difficulty curve
│   │   └── scoring.js      # Score calculation
│   └── utils/
│       ├── constants.js
│       └── helpers.js
├── assets/
│   ├── sprites/            # Sprite sheets (Kraken, houses, FX)
│   ├── tiles/              # Background tiles
│   └── ui/                 # Buttons, HUD elements
├── audio/
│   ├── sfx/                # .wav or generated sounds
│   └── music/              # Optional ambient track
├── plans/                  # This folder
└── CREDITS.md
```

---

## Phase 1 — Core Engine (Days 2–3)

| Step | Task | Details |
|------|------|---------|
| 1.1 | **Game loop** (`game.js`) | Fixed timestep (60 tps), `requestAnimationFrame`, delta accumulator. |
| 1.2 | **Scene manager** | Stack-based. `push(scene)`, `pop()`, `replace(scene)`. Each scene has `enter()`, `update(dt)`, `render(ctx)`, `exit()`. |
| 1.3 | **Renderer** (`Renderer.js`) | Canvas 2D wrapper. Handles scaling to fit viewport, pixel-perfect rendering, clear/draw cycle. |
| 1.4 | **Input** (`Input.js`) | Pointer events (mouse + touch). Emits `{ x, y, type }` normalised to game coords. Optional keyboard map. |
| 1.5 | **Asset loader** (`AssetLoader.js`) | `load(manifest)` → `Promise.all`. Returns `Map<name, Image>`. Fallback: coloured rect on failure. |

### Pseudocode — Game Loop

```js
const TICK = 1000 / 60;
let acc = 0, prev = performance.now();

function frame(now) {
  acc += now - prev;
  prev = now;
  while (acc >= TICK) {
    scene.update(TICK);
    acc -= TICK;
  }
  renderer.clear();
  scene.render(renderer.ctx, acc / TICK); // lerp factor
  requestAnimationFrame(frame);
}
```

---

## Phase 2 — Entities & Rendering (Days 4–5)

| Step | Task | Details |
|------|------|---------|
| 2.1 | **House entity** | Sprite, position, hit-box, damage states (intact → cracked → smashed). |
| 2.2 | **Kraken entity** | Animated sprite. States: idle, aiming, smashing, recovering. State machine with timer-driven transitions. |
| 2.3 | **Placeholder art** | Coloured rects + labels until real sprites are integrated. |
| 2.4 | **Background** | Tiled ocean / shoreline from sprite tiles. |
| 2.5 | **HUD** | Score, level number, round indicator. Drawn on canvas. |

---

## Phase 3 — Memory-Game Logic (Days 6–7)

| Step | Task | Details |
|------|------|---------|
| 3.1 | **Sequence generator** (`sequence.js`) | `generateSequence(length, houseCount)` → `[houseId, ...]`. Weighted random, no immediate repeats. |
| 3.2 | **Show phase** (`ShowScene.js`) | Iterate sequence, highlight each house for 1.5 s with pulsing glow + pointer arrow. |
| 3.3 | **Attempt phase** (`AttemptScene.js`) | Player clicks a house → Kraken aims → smashes. Compare to expected sequence index. |
| 3.4 | **Result phase** (`ResultScene.js`) | Correct: score += points, smash animation, success SFX. Wrong: error SFX, show correct house, option to retry. |
| 3.5 | **Difficulty curve** (`difficulty.js`) | Config object per level: `{ houses: 3–6, sequenceLength: 1–5, showTime: 1.5–0.8s, distractors: bool }`. |
| 3.6 | **Round state** | Value object `{ level, round, sequence, currentIndex, score }`. Reset between rounds. |

---

## Phase 4 — Audio (Day 8)

| Step | Task | Details |
|------|------|---------|
| 4.1 | **Audio module** (`Audio.js`) | Create `AudioContext` on first user gesture. Pool of buffer sources. |
| 4.2 | **SFX generation** | Procedural: oscillator + gain envelope for chime/buzzer. Noise buffer + filter for splash/crack. |
| 4.3 | **SFX from files** (optional) | Load tiny `.wav` files (<20 KB) as alternative. |
| 4.4 | **Mute / volume** | Global gain node. Mute toggle in menu. Persist preference in `localStorage`. |
| 4.5 | **Mobile unlock** | Resume `AudioContext` on first `pointerdown` / `touchstart`. |

### SFX Table

| Sound | Trigger | Approach |
|-------|---------|----------|
| Splash | Kraken appears / idle | Noise → bandpass filter, short decay |
| Tentacle slam | Smash animation start | Low sine sweep + noise burst |
| Wood crack | House takes damage | Noise → highpass, sharp attack |
| Success chime | Correct answer | Two-tone sine (C5 → E5), 0.3 s |
| Error buzzer | Wrong answer | Square wave 200 Hz, 0.4 s, quick fade |

---

## Phase 5 — Menus, Persistence & Polish (Days 9–10)

| Step | Task | Details |
|------|------|---------|
| 5.1 | **Menu scene** | Title, "Start" button, best score display, mute toggle. |
| 5.2 | **Level intro** | Brief screen: "Level N — N houses, sequence of M". |
| 5.3 | **Persistence** | `localStorage`: `kraken_bestScore`, `kraken_level`. Load on boot, save on level complete. |
| 5.4 | **Particles / effects** | Simple particle emitter for debris on smash. Screen shake (translate canvas). |
| 5.5 | **Real sprite integration** | Replace placeholders with 8bitcn-style pixel art. Update `CREDITS.md`. |
| 5.6 | **Responsive canvas** | Resize listener, maintain aspect ratio, DPR scaling. |

---

## Phase 6 — Testing & Ship (Days 11–12)

| Step | Task | Details |
|------|------|---------|
| 6.1 | **Manual QA** | Run through checklist (see `testing_and_qa_plan.md`). |
| 6.2 | **Unit tests** | Vitest: `sequence.test.js`, `scoring.test.js`, `difficulty.test.js`. |
| 6.3 | **Cross-browser** | Chrome, Firefox, Safari, mobile Safari, Chrome Android. |
| 6.4 | **Performance audit** | 60 fps on mid-range phone. Lighthouse check. |
| 6.5 | **Build & deploy** | `npm run build` → `dist/`. Deploy to GitHub Pages / Netlify. |
| 6.6 | **README.md** | Setup instructions, screenshots, credits link. |

---

## Nice-to-Haves (Time-Boxed: 1–2 days)

- [ ] Multiple Kraken skins / colour variants.
- [ ] Combo multiplier for consecutive correct answers.
- [ ] "Survival mode" — endless with increasing speed.
- [ ] Ambient ocean background music (looping).
- [ ] Leaderboard via simple JSON-bin or similar (optional backend).
- [ ] Screen reader announcements for accessibility.

---

## Risk Register

| Risk | Mitigation |
|------|------------|
| 8bitcn.com assets unsuitable / licence unclear | Use placeholder art; document in CREDITS.md; swap later |
| Web Audio latency on mobile | Pre-decode buffers; keep sounds < 0.5 s; test early |
| Scope creep beyond 12 days | Strict phase gates; nice-to-haves only after Phase 6 |
| Canvas performance on low-end devices | Limit sprites to < 30 per frame; use offscreen canvas |
