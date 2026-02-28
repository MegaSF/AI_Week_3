---
connects_to:
  - ../plans/architecture.md
purpose: "Define the game loop, state machine patterns, module boundaries, asset pipeline, and npm script configuration for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Web Architecture Knowledge

## Summary

This file defines the software engineering architecture of Kraken Memory-Smash: the game loop, scene/state management, module boundaries, the asset loading pipeline, npm scripts, and the Vite build configuration. It translates the module overview and game loop pseudocode from `architecture.md` §3–§5 into actionable engineering patterns.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §3 Tech Stack & Tooling | npm scripts, Vite config, folder structure, ESLint/Prettier |
| §5 Game Architecture — Module Overview | Module dependency graph, interface contracts, coupling rules |
| §5 Game Architecture — Game Loop | Fixed-timestep implementation details and edge cases |
| §5 Game Architecture — Scene Interface | Scene lifecycle, data passing, transition patterns |
| §10 Data & Persistence | localStorage read/write patterns, schema, error handling |

---

## Guidelines

### Module Dependency Graph

```
main.js
  └── Game
        ├── SceneManager
        │     └── Scene (interface)
        │           ├── MenuScene
        │           ├── LevelIntroScene
        │           ├── ShowScene
        │           ├── AttemptScene
        │           ├── ResultScene
        │           ├── LevelCompleteScene
        │           └── GameOverScene
        ├── Renderer
        ├── Input
        ├── Audio
        └── AssetLoader
```

**Coupling rules:**
- `Game` owns all systems (`Renderer`, `Input`, `Audio`, `AssetLoader`) and the `SceneManager`.
- Scenes receive system references via their `enter(data)` method or constructor.
- Scenes **never import systems directly** — they use the references passed to them.
- Logic modules (`sequence.js`, `difficulty.js`, `scoring.js`) are **pure functions** with no side effects and no system imports.
- Entity classes (`Kraken`, `House`, `Effect`) hold state and rendering logic but do not reference systems.

### Game Loop — Fixed Timestep with Interpolation

```js
const TICK_RATE = 60;
const TICK_MS = 1000 / TICK_RATE;
const MAX_FRAME_TIME = 250; // prevent spiral of death

export class Game {
  #accumulator = 0;
  #previousTime = 0;
  #running = false;

  start() {
    this.#previousTime = performance.now();
    this.#running = true;
    requestAnimationFrame((t) => this.#loop(t));
  }

  #loop(now) {
    if (!this.#running) return;

    let frameTime = now - this.#previousTime;
    this.#previousTime = now;

    // Clamp to prevent spiral of death (e.g., tab was backgrounded)
    if (frameTime > MAX_FRAME_TIME) frameTime = MAX_FRAME_TIME;

    this.#accumulator += frameTime;

    // Fixed-rate updates
    while (this.#accumulator >= TICK_MS) {
      this.sceneManager.current.update(TICK_MS);
      this.#accumulator -= TICK_MS;
    }

    // Render with interpolation
    const alpha = this.#accumulator / TICK_MS;
    this.renderer.clear();
    this.sceneManager.current.render(this.renderer.ctx, alpha);

    requestAnimationFrame((t) => this.#loop(t));
  }

  stop() {
    this.#running = false;
  }
}
```

**Key details:**
- `MAX_FRAME_TIME` (250 ms) prevents the "spiral of death" when the tab is backgrounded and returns with a huge delta.
- `alpha` (0–1) is the interpolation factor for smooth rendering between fixed updates.
- The loop self-schedules via `requestAnimationFrame` (never `setInterval`).

### Scene Manager Pattern

```js
export class SceneManager {
  #scenes = {};
  #current = null;
  #game;

  constructor(game) {
    this.#game = game;
  }

  register(name, SceneClass) {
    this.#scenes[name] = SceneClass;
  }

  replace(name, data = {}) {
    if (this.#current) this.#current.exit();
    const SceneClass = this.#scenes[name];
    this.#current = new SceneClass(this.#game);
    this.#current.enter(data);
  }

  get current() { return this.#current; }
}
```

**Scene lifecycle:**
1. `SceneManager.replace('show', { level: 3, sequence: [1, 3, 0] })`
2. Current scene's `exit()` is called (cleanup timers, listeners).
3. New scene is instantiated with a reference to `Game`.
4. New scene's `enter(data)` is called with the transition data.
5. Game loop now calls `update()` and `render()` on the new scene.

### Scene Interface Contract

Every scene must implement:

```js
class Scene {
  constructor(game) {
    this.game = game;          // access to systems via game.audio, game.renderer, etc.
  }
  enter(data) {}               // initialise scene state from transition data
  exit() {}                    // cleanup (clear timers, remove listeners)
  update(dt) {}                // fixed-step logic, dt = TICK_MS (≈16.67 ms)
  render(ctx, alpha) {}        // draw, alpha = interpolation 0–1
  onInput(event) {}            // normalised input event { type, x, y }
}
```

### Asset Pipeline

```
1. Define manifest (JS object: name → path)
2. AssetLoader.load(manifest)
3. For each entry:
   a. Create Image element, set src
   b. On load → cache in Map
   c. On error → generate magenta fallback canvas, cache it
4. Promise.all waits for everything
5. Game calls assetLoader.get(name) during render
```

**Manifest location**: `src/utils/constants.js` or a dedicated `src/assets-manifest.js`.

### Vite Configuration

```js
// vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'assets',  // static assets served at /
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0, // don't inline images as base64
  },
  server: {
    open: true,
  },
});
```

**Note**: Audio files in `audio/` should also be in the public directory or imported explicitly.

### npm Scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint src/",
    "format": "prettier --write src/",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

### Data Persistence Patterns

```js
// src/utils/storage.js
const KEYS = {
  bestScore:    'kraken_bestScore',
  highestLevel: 'kraken_highestLevel',
  audioPrefs:   'kraken_audioPrefs',
  tutorialSeen: 'kraken_tutorialSeen',
};

export function save(key, value) {
  try {
    localStorage.setItem(KEYS[key] || key, JSON.stringify(value));
  } catch {
    // Quota exceeded or private browsing — fail silently
  }
}

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(KEYS[key] || key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback; // Corrupt data — return fallback
  }
}
```

**Rules:**
- All reads wrapped in try/catch (corrupt data, private browsing).
- All writes wrapped in try/catch (quota exceeded).
- Never block gameplay on storage failure.
- All keys prefixed with `kraken_` to avoid collisions.

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Language | Vanilla JavaScript (ES modules) | No TypeScript per project goals; keeps tooling simple |
| Bundler | Vite | Fast HMR, zero-config for vanilla JS, tiny output |
| Test runner | Vitest | Native ESM, integrates with Vite |
| Runtime dependencies | Zero | Pure browser APIs; no Howler.js, no Pixi.js |
| Module system | ES modules (`import`/`export`) | Native browser support; Vite handles bundling |
| Game loop | Fixed timestep (60 Hz) + interpolated render | Deterministic physics; smooth visuals |
| Scene management | Replace pattern (not stack) | Simple game has linear flow; no need for push/pop |
| State between rounds | New object per round (immutable previous) | Clean separation; easy to display results |
| Entry point | `src/main.js` → creates `Game` instance | Single entry; Vite resolves from `index.html` script tag |

---

## Pitfalls

1. **Spiral of death** — If `update()` takes longer than TICK_MS, the accumulator grows forever. Clamp `frameTime` to MAX_FRAME_TIME (250 ms).
2. **Allocations in the game loop** — Creating objects every frame triggers garbage collection pauses. Pre-allocate, pool, and reuse objects where possible.
3. **Scene memory leaks** — If a scene sets up `setTimeout` or event listeners in `enter()` but doesn't clean them up in `exit()`, they persist and cause bugs.
4. **Circular imports** — If `Game` imports `Scene` and `Scene` imports `Game`, bundlers may fail or produce undefined values. Pass `game` reference via constructor, don't import it.
5. **Synchronous asset loading** — If assets aren't fully loaded before the first frame renders, `get()` returns `undefined`. Always `await assetLoader.load()` before `game.start()`.
6. **Vite public directory confusion** — Files in `publicDir` are served at root (`/`). An image at `assets/sprites/kraken.png` is accessed as `/sprites/kraken.png` in code.
7. **localStorage in private browsing** — Safari private browsing throws on `setItem`. Always wrap in try/catch.

---

## Checklists

### Project Scaffold
- [ ] `package.json` created with all scripts (dev, build, preview, lint, format, test)
- [ ] `vite.config.js` configured with correct `root`, `publicDir`, `build.outDir`
- [ ] `eslint.config.js` created (flat config format)
- [ ] `.prettierrc` created
- [ ] `index.html` with canvas element and script tag pointing to `src/main.js`
- [ ] Folder structure matches architecture.md §3

### Game Loop Verification
- [ ] Game loop uses `requestAnimationFrame` (never `setInterval`)
- [ ] Fixed timestep at 60 Hz (TICK_MS ≈ 16.67 ms)
- [ ] `MAX_FRAME_TIME` clamp prevents spiral of death
- [ ] Interpolation alpha passed to `render(ctx, alpha)`
- [ ] Game loop can be started and stopped cleanly

### Scene System Verification
- [ ] All 7 scenes registered with SceneManager
- [ ] `enter(data)` receives correct transition data
- [ ] `exit()` cleans up all timers and listeners
- [ ] `update(dt)` receives fixed timestep value
- [ ] `render(ctx, alpha)` receives canvas context and interpolation factor
- [ ] `onInput(event)` receives normalised input events
- [ ] Scene transitions work: Menu→LevelIntro→Show→Attempt→Result→LevelComplete→GameOver

### Data Persistence Verification
- [ ] `save()` and `load()` functions handle try/catch
- [ ] All keys use `kraken_` prefix
- [ ] Best score saves and loads correctly
- [ ] Audio preferences save and load correctly
- [ ] Tutorial-seen flag saves and loads correctly
- [ ] Corrupt localStorage data returns fallback values
- [ ] Private browsing mode doesn't crash the game

---

## Mini Examples

### Minimal main.js entry point

```js
// src/main.js
import { Game } from './game.js';

const canvas = document.getElementById('game-canvas');
const game = new Game(canvas);

(async () => {
  await game.init();
  game.start();
})();
```

### Minimal index.html

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kraken Memory-Smash</title>
  <style>
    body { margin: 0; background: #0a0a2e; display: flex; justify-content: center; align-items: center; height: 100vh; }
    canvas { image-rendering: pixelated; image-rendering: crisp-edges; }
  </style>
</head>
<body>
  <canvas id="game-canvas" role="application" aria-label="Kraken Memory-Smash game"></canvas>
  <div id="game-announcer" aria-live="polite" aria-atomic="true"
       style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;"></div>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

### Round value-object (immutable pattern)

```js
function createRound(level) {
  const config = getDifficultyConfig(level);
  return Object.freeze({
    level,
    houseCount: config.houseCount,
    sequenceLength: config.sequenceLength,
    showTimeMs: config.showTimeMs,
    sequence: generateSequence(config.sequenceLength, config.houseCount),
    currentIndex: 0,
    score: 0,
    mistakes: 0,
    consecutiveCorrect: 0,
    distractors: config.distractors,
  });
}

// To "update" a round, create a new object:
function advanceRound(round) {
  return Object.freeze({ ...round, currentIndex: round.currentIndex + 1 });
}
```
