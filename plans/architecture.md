# Kraken Memory-Smash — Architecture Document

---

## 1. Project Goals & Non-Goals

### Goals

- Build a small, fun, accessible **browser-based memory game** themed around a Kraken smashing houses.
- Run in **all modern browsers** (Chrome, Firefox, Safari, Edge — desktop & mobile).
- Use **npm** for tooling, **HTML + JavaScript** (no TypeScript), and **Canvas 2D** for rendering.
- Integrate **pixel-art assets** from 8bitcn.com (with proper attribution).
- Implement **sound effects in JavaScript** via the Web Audio API.
- Deliver a playable experience with **5+ levels of increasing difficulty**, score tracking, and persistence.

### Non-Goals

- Multiplayer or networked features.
- Backend / server-side logic.
- Monetisation, ads, or in-app purchases.
- TypeScript, React, or heavyweight frameworks.
- Native mobile builds (PWA stretch-goal only).

### Definition of Done

The game is "done" when a player can:

1. Start from a menu.
2. Complete at least 5 levels with increasing difficulty.
3. See score, hear SFX, and experience animations for correct/wrong answers.
4. View a "game complete" screen with best score.
5. Return later and see their best score persisted.

---

## 2. User Experience

### Core Loop

```
Menu → Level Intro → Show Phase → Attempt Phase → Result → (next round or Level Complete) → …
```

### Game States

| State | Description |
|-------|-------------|
| **Menu** | Title screen, "Start" button, best score, mute toggle. |
| **LevelIntro** | Brief overlay: "Level N — Remember N houses!" (1.5 s). |
| **Show** | Target house(es) highlighted in sequence. Player watches. |
| **Attempt** | Player clicks houses in remembered order. Kraken smashes each. |
| **Result** | Per-attempt feedback: ✅ correct → score + smash FX, ❌ wrong → buzzer + reveal. |
| **LevelComplete** | Summary: score gained, "Next Level" button. |
| **GameOver** | Final score, best score, "Play Again" button. |

### Difficulty Progression

| Level | Houses | Sequence Length | Show Time / Target | Distractors |
|-------|--------|-----------------|--------------------|-------------|
| 1 | 3 | 1 | 1.5 s | None |
| 2 | 3 | 2 | 1.5 s | None |
| 3 | 4 | 3 | 1.2 s | None |
| 4 | 5 | 3 | 1.0 s | Slight wobble on non-targets |
| 5 | 5 | 4 | 1.0 s | Colour shift distraction |
| 6+ | 6 | 5 | 0.8 s | Moving clouds / waves |

---

## 3. Tech Stack & Tooling

### Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Bundler / dev server | **Vite** | Fast HMR, zero-config for vanilla JS, tiny output. |
| Linter | **ESLint** (flat config) | Catches bugs early. |
| Formatter | **Prettier** | Consistent style. |
| Test runner | **Vitest** | Native ESM, fast, integrates with Vite. |
| Runtime deps | **None** | Pure browser APIs (Canvas, Web Audio, localStorage). |

### npm Scripts

```json
{
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview",
  "lint": "eslint src/",
  "format": "prettier --write src/",
  "test": "vitest run",
  "test:watch": "vitest"
}
```

### Folder Structure

```
kraken-memory-smash/
├── index.html
├── package.json
├── vite.config.js
├── eslint.config.js
├── .prettierrc
├── src/
│   ├── main.js
│   ├── game.js
│   ├── scenes/
│   │   ├── MenuScene.js
│   │   ├── LevelIntroScene.js
│   │   ├── ShowScene.js
│   │   ├── AttemptScene.js
│   │   ├── ResultScene.js
│   │   └── GameOverScene.js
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
│   │   ├── sequence.js
│   │   ├── difficulty.js
│   │   └── scoring.js
│   └── utils/
│       ├── constants.js
│       └── helpers.js
├── assets/
│   ├── sprites/
│   ├── tiles/
│   └── ui/
├── audio/
│   └── sfx/
├── plans/
├── CREDITS.md
└── README.md
```

---

## 4. Rendering Approach

### Choice: Canvas 2D

**Why Canvas over DOM sprites:**

- Pixel-perfect rendering with integer coordinates — ideal for pixel art.
- Single draw surface; no layout reflows.
- Simple animation loop: clear → draw every frame.
- Easy screen-shake (translate the canvas context).

### Sprite Handling

- Assets stored as **sprite sheets** (max 512 × 512 px).
- Each frame defined by `{ x, y, w, h }` in a **sprite-map object**.
- `ctx.drawImage(sheet, sx, sy, sw, sh, dx, dy, dw, dh)` for rendering.

```js
// Sprite map example
const KRAKEN_FRAMES = {
  idle:      [{ x: 0,   y: 0, w: 128, h: 128 }, { x: 128, y: 0, w: 128, h: 128 }],
  smash:     [{ x: 0, y: 128, w: 128, h: 128 }, { x: 128, y: 128, w: 128, h: 128 }],
  recover:   [{ x: 0, y: 256, w: 128, h: 128 }],
};
```

### Asset Loading

```js
class AssetLoader {
  #cache = new Map();

  async load(manifest) {
    const entries = Object.entries(manifest);
    const promises = entries.map(([name, path]) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { this.#cache.set(name, img); resolve(); };
        img.onerror = () => {
          console.warn(`Asset failed: ${name}`);
          this.#cache.set(name, this.#fallback(64, 64));
          resolve(); // don't reject — use fallback
        };
        img.src = path;
      })
    );
    await Promise.all(promises);
  }

  get(name) { return this.#cache.get(name); }

  #fallback(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#ff00ff'; // magenta = missing
    x.fillRect(0, 0, w, h);
    return c; // returns a canvas element (drawable via drawImage)
  }
}
```

---

## 5. Game Architecture

### Module Overview

```
main.js  ─→  Game
               ├── SceneManager  (push / pop / replace scenes)
               ├── Renderer      (canvas context, scaling, clear/draw)
               ├── Input         (pointer + keyboard events → normalised coords)
               ├── Audio         (Web Audio context, play SFX)
               ├── AssetLoader   (manifest → Image cache)
               └── Scenes
                    ├── MenuScene
                    ├── ShowScene        ─→ Kraken, House[], Effect
                    ├── AttemptScene     ─→ Kraken, House[]
                    ├── ResultScene
                    └── GameOverScene
```

### Game Loop (Fixed Timestep)

```js
const TICK_MS = 1000 / 60; // 60 updates per second

export class Game {
  #acc = 0;
  #prev = 0;

  start() {
    this.#prev = performance.now();
    requestAnimationFrame((t) => this.#loop(t));
  }

  #loop(now) {
    this.#acc += now - this.#prev;
    this.#prev = now;

    // Fixed-rate updates
    while (this.#acc >= TICK_MS) {
      this.sceneManager.current.update(TICK_MS);
      this.#acc -= TICK_MS;
    }

    // Render with interpolation factor
    const alpha = this.#acc / TICK_MS;
    this.renderer.clear();
    this.sceneManager.current.render(this.renderer.ctx, alpha);

    requestAnimationFrame((t) => this.#loop(t));
  }
}
```

### Scene Interface

Every scene implements:

```js
class Scene {
  enter(data)       {}  // called when scene becomes active
  exit()            {}  // called when scene is replaced/popped
  update(dt)        {}  // fixed-step logic (dt in ms)
  render(ctx, alpha){}  // draw, alpha = interpolation 0–1
  onInput(event)    {}  // receives normalised input events
}
```

### State Between Rounds

```js
// Round value-object — created fresh each round
const round = {
  level: 3,
  sequenceLength: 3,
  sequence: [2, 0, 4],     // target house IDs in order
  currentIndex: 0,          // which target the player is on
  score: 0,
  mistakes: 0,
};
```

State is **never mutated across rounds** — a new object is created when the next round begins, keeping previous state immutable for result display.

---

## 6. Entities & Components

### Kraken

| Property | Type | Description |
|----------|------|-------------|
| `state` | enum | `idle`, `aiming`, `smashing`, `recovering` |
| `position` | `{x, y}` | Centre of the Kraken on canvas |
| `targetHouse` | `House \| null` | The house it's about to smash |
| `animTimer` | `number` | ms remaining in current animation |
| `frameIndex` | `number` | Current sprite frame |

**State Machine:**

```
idle ──(player clicks house)──→ aiming ──(aim timer done)──→ smashing ──(smash timer done)──→ recovering ──(recover timer done)──→ idle
```

### House

| Property | Type | Description |
|----------|------|-------------|
| `id` | `number` | Index (0-based) |
| `position` | `{x, y}` | Top-left corner |
| `damage` | `0 \| 1 \| 2` | 0 = intact, 1 = cracked, 2 = smashed |
| `highlighted` | `boolean` | True during Show phase |
| `hitBox` | `{x, y, w, h}` | Clickable area |

### Effect

| Property | Type | Description |
|----------|------|-------------|
| `type` | `'particle' \| 'shake'` | Effect kind |
| `position` | `{x, y}` | Origin |
| `lifetime` | `number` | ms remaining |
| `particles` | `array` | For particle type: `[{x, y, vx, vy, life}]` |

---

## 7. Memory-Game Logic

### Data Model

```js
// Generated at the start of each round
const target = {
  sequence: [1, 3, 0],  // house IDs to remember
  length: 3,
};
```

### Sequence Generation

```js
export function generateSequence(length, houseCount) {
  const seq = [];
  let last = -1;
  for (let i = 0; i < length; i++) {
    let next;
    do {
      next = Math.floor(Math.random() * houseCount);
    } while (next === last);
    seq.push(next);
    last = next;
  }
  return seq;
}
```

- No immediate repeats (adjacent elements always differ).
- All house IDs equally likely (uniform random).
- As difficulty increases, `length` and `houseCount` grow per the difficulty table.

### Show Phase

1. Iterate through `sequence` with a timer.
2. For each target:
   - Highlight the house (pulsing yellow border, pointer arrow above).
   - Hold for `showTime` ms (1500 → 800 ms as difficulty rises).
   - Remove highlight, pause 300 ms, move to next.
3. After last target shown, transition to **Attempt** phase.

### Attempt Phase — Player-Triggered

The **player** controls which house the Kraken smashes:

1. Player clicks/taps a house.
2. Kraken aims at that house → smash animation.
3. Compare clicked house ID with `sequence[currentIndex]`.
   - **Correct**: increment `currentIndex`, add score, play success SFX, show smash effect.
   - **Wrong**: play error SFX, flash correct house, increment `mistakes`. If `mistakes >= 2` → round failed, go to result.
4. If `currentIndex === sequence.length` → round complete → Result scene.

### Difficulty Algorithm

```js
export function getDifficultyConfig(level) {
  return {
    houseCount:     Math.min(3 + Math.floor(level / 2), 6),
    sequenceLength: Math.min(1 + level, 5),
    showTimeMs:     Math.max(1500 - (level - 1) * 150, 800),
    distractors:    level >= 4,
  };
}
```

---

## 8. Input Handling

### Pointer Events (Mouse + Touch)

```js
class Input {
  #listeners = [];

  init(canvas) {
    const handler = (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      this.#emit({ type: e.type, x, y });
    };
    canvas.addEventListener('pointerdown', handler);
    canvas.addEventListener('pointerup', handler);
  }

  onInput(cb) { this.#listeners.push(cb); }
  #emit(ev) { this.#listeners.forEach(cb => cb(ev)); }
}
```

### Keyboard (Optional but Recommended)

- Arrow keys: move focus between houses (visual focus ring).
- Enter / Space: select focused house.
- `M`: toggle mute.
- `Escape`: return to menu.

### Accessibility Notes

- Ensure canvas has `role="application"` and `aria-label`.
- Announce state changes via a hidden live region (`aria-live="polite"`).
- High-contrast highlight for focused house.

---

## 9. Audio Design (JS Sound Effects)

### Approach

Primary: **Web Audio API** with procedural oscillators and noise buffers.  
Fallback for complex sounds: tiny pre-recorded `.wav` files (< 20 KB each).

### Audio Module

```js
class Audio {
  #ctx;
  #masterGain;

  init() {
    this.#ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.#masterGain = this.#ctx.createGain();
    this.#masterGain.connect(this.#ctx.destination);
    this.#unlockMobile();
  }

  #unlockMobile() {
    const resume = () => {
      if (this.#ctx.state === 'suspended') this.#ctx.resume();
      document.removeEventListener('pointerdown', resume);
    };
    document.addEventListener('pointerdown', resume, { once: true });
  }

  setVolume(v) { this.#masterGain.gain.value = v; } // 0.0–1.0
  mute()       { this.#masterGain.gain.value = 0; }
}
```

### SFX List

| Sound | Trigger | Method | Recipe |
|-------|---------|--------|--------|
| Splash | Kraken appears | `.wav` file | Filtered noise, 0.4 s |
| Tentacle slam | Smash start | Procedural | Low sine sweep (80→40 Hz) + noise burst, 0.3 s |
| Wood crack | House damage | `.wav` file | Sharp noise, highpass 2 kHz, 0.2 s |
| Success chime | Correct answer | Procedural | Sine C5→E5, 0.3 s |
| Error buzzer | Wrong answer | Procedural | Square 200 Hz, gain decay, 0.4 s |
| UI click | Button press | Procedural | Short sine tick, 0.05 s |

### Mobile Autoplay

- `AudioContext` is created in `suspended` state on mobile.
- Resumed on first `pointerdown` event (see `#unlockMobile` above).
- All `play*()` methods check `ctx.state` before scheduling sounds.

---

## 10. Data & Persistence

### Storage Schema

```js
// localStorage keys
const KEYS = {
  bestScore:    'kraken_bestScore',     // number
  highestLevel: 'kraken_highestLevel',  // number
  audioPrefs:   'kraken_audioPrefs',    // { muted: bool, volume: number }
};
```

### Read / Write Helpers

```js
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* quota exceeded — fail silently */ }
}

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
```

### No Backend

All data lives in the browser. Clearing `localStorage` resets everything — this is documented in the README.

---

## 11. Performance Considerations

| Concern | Target | Strategy |
|---------|--------|----------|
| Frame rate | 60 fps | Fixed timestep, minimal per-frame allocations. |
| Draw calls | ≤ 30 / frame | Batch similar sprites; use sprite sheets. |
| Asset size | < 500 KB total | Sprite sheets ≤ 512×512 PNG; compress with `optipng`. |
| JS bundle | < 50 KB minified | Vite tree-shaking; zero runtime deps. |
| Memory | < 50 MB heap | Pool particle objects; reuse arrays. |
| Mobile | Smooth on mid-range | Test on throttled CPU (Chrome DevTools). |
| Canvas scaling | Crisp pixels | `image-rendering: pixelated`; integer scale factors. |

### Tips

- Use `requestAnimationFrame` — never `setInterval`.
- Avoid `ctx.save()` / `ctx.restore()` in hot path; manually reset transforms.
- Pre-composite static backgrounds to an offscreen canvas.

---

## 12. Testing & Debugging

### Manual Checklist (Run Before Each Milestone)

1. Menu → Start loads Level 1.
2. Show phase highlights houses in correct order.
3. Clicking correct house → score + SFX + animation.
4. Clicking wrong house → error SFX + correct house revealed.
5. Level progresses after sequence completed.
6. Difficulty visibly increases.
7. Audio mute/unmute works.
8. Mobile: touch input + audio works.
9. Best score persists across refresh.
10. Canvas scales on window resize.

### Unit Tests (Vitest)

| Test file | Coverage |
|-----------|----------|
| `sequence.test.js` | Correct length, range, no repeats |
| `scoring.test.js` | Score calc, streak bonus, no negatives |
| `difficulty.test.js` | Config per level, monotonic increase |

### Debug Aids

- `DEBUG` flag in `constants.js` → renders state overlay on canvas.
- Console logging of scene transitions and sequence data.
- Vite HMR for rapid visual iteration.

---

## 13. Milestones

### MVP (Phases 0–3)

| Milestone | Deliverable | Target |
|-----------|-------------|--------|
| **M1: Scaffold** | Project boots, blank canvas, dev server runs. | Day 1 |
| **M2: Engine** | Game loop, scene manager, input, asset loader, placeholder art. | Day 3 |
| **M3: Gameplay** | Full show → attempt → result loop with 3 levels. Placeholder art + SFX. | Day 7 |

### Polish (Phases 4–6)

| Milestone | Deliverable | Target |
|-----------|-------------|--------|
| **M4: Audio & Art** | All SFX implemented. Real pixel-art sprites integrated. | Day 9 |
| **M5: UX & Persist** | Menu, level intros, score persistence, responsive canvas, particles. | Day 10 |
| **M6: Ship** | Cross-browser QA, unit tests green, build + deploy, README. | Day 12 |

### Nice-to-Haves (Time-Boxed: 1–2 Days After M6)

- [ ] Multiple Kraken skins.
- [ ] Combo score multiplier.
- [ ] Survival / endless mode.
- [ ] Ambient ocean music loop.
- [ ] Leaderboard (JSON-bin or similar).
- [ ] Screen reader announcements.
- [ ] PWA offline support.

---

## 14. Legal / Attribution Notes

### Licensing

- **All assets from 8bitcn.com** (or any external source) must be verified for licence compliance before inclusion.
- If licence is unclear, **do not include the asset** — use a placeholder and file an issue.
- Prefer **CC0**, **CC-BY**, or **MIT**-licenced assets.

### CREDITS.md

Maintain a `CREDITS.md` at the project root with this structure:

```markdown
# Credits & Attribution

## Visual Assets

| Asset | Source | Author | Licence | Modifications |
|-------|--------|--------|---------|---------------|
| Kraken sprite sheet | https://8bitcn.com/... | Author Name | CC-BY-4.0 | Recoloured tentacles |
| House tiles | https://8bitcn.com/... | Author Name | CC0 | None |

## Audio

| Sound | Source | Author | Licence | Modifications |
|-------|--------|--------|---------|---------------|
| splash.wav | https://freesound.org/... | Author Name | CC0 | Trimmed to 0.4 s |

## Fonts

| Font | Source | Author | Licence |
|------|--------|--------|---------|
| Press Start 2P | Google Fonts | CodeMan38 | OFL |

## Tools & Libraries

| Tool | Licence |
|------|---------|
| Vite | MIT |
| Vitest | MIT |
```

### Process

1. Before adding any asset, record its source and licence.
2. Review `CREDITS.md` before each release.
3. Include a visible "Credits" link in the game menu.
