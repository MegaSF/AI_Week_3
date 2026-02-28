# Parallel Agent Execution Plan — Kraken Memory-Smash

> Launch up to **5 coding agents simultaneously** after a brief shared-contracts setup. Each agent gets an isolated prompt, produces specific files, and codes against agreed interfaces.

---

## Pre-Requisite: Shared Contracts (Do This First — 1 Agent, ~10 min)

Before launching parallel agents, one agent must create the shared contracts file that all others depend on. Use **Agent 0** below.

### Dependency Diagram

```
                  ┌──────────────────┐
                  │  AGENT 0: Setup  │  ← do this FIRST
                  │  (contracts +    │
                  │   scaffolding)   │
                  └──────┬───────────┘
          ┌──────────────┼──────────────────────┐
          ▼              ▼              ▼        ▼
   ┌────────────┐ ┌────────────┐ ┌──────────┐ ┌──────────────┐
   │ AGENT 1    │ │ AGENT 2    │ │ AGENT 3  │ │ AGENT 4      │
   │ Pure Logic │ │ Audio      │ │ Renderer │ │ Assets/Docs  │
   │ + Tests    │ │ System     │ │ Entities │ │              │
   └─────┬──────┘ └─────┬──────┘ └────┬─────┘ └──────────────┘
         │               │             │          (no code deps)
         ▼               ▼             ▼
       ┌─────────────────────────────────┐
       │ AGENT 5: Scenes + Integration   │  ← launch AFTER 0–3 finish
       └─────────────────────────────────┘
```

**Agents 1, 2, 3, 4** → launch simultaneously right after Agent 0 finishes.  
**Agent 5** → launch after Agents 0–3 finish (it wires everything together).

---

## Agent 0 — Scaffolding & Shared Contracts

**Launch:** First, alone.  
**Duration:** ~10 minutes.  
**Files created:** 9 files.

### Prompt for Agent 0

```
You are building the foundation for a browser game called "Kraken Memory-Smash".
Create the project scaffolding and shared contracts that other agents will code against.

WORKSPACE: /Users/evanrhea/AI_Week_3

Read all files in the plans/ and knowledge/ folders first to understand the full architecture, game design, art direction, level design, sound design, and UI/UX requirements before writing any code.

## Tasks

1. Create `package.json` with:
   - name: "kraken-memory-smash"
   - scripts: dev (vite), build (vite build), preview (vite preview), lint (eslint src/), format (prettier --write src/), test (vitest run), test:watch (vitest)
   - devDependencies: vite, eslint, prettier, vitest

2. Create `vite.config.js` — default Vite config, no framework plugin needed.

3. Create `eslint.config.js` — flat config, browser globals, ES2022.

4. Create `.prettierrc` — singleQuote: true, semi: true, trailingComma: 'es5'.

5. Create `index.html`:
   - Minimal HTML5 with a <canvas id="game-canvas" width="480" height="720"></canvas>
   - Style: body margin 0, overflow hidden, background #0a0a2a, canvas centered with image-rendering: pixelated
   - <script type="module" src="/src/main.js"></script>

6. Create `src/utils/constants.js` with these EXACT exports:
   export const CANVAS_WIDTH = 480;
   export const CANVAS_HEIGHT = 720;
   export const TICK_MS = 1000 / 60;
   export const MAX_MISTAKES = 2;

   export const LS_KEYS = {
     bestScore: 'kraken_bestScore',
     highestLevel: 'kraken_highestLevel',
     audioPrefs: 'kraken_audioPrefs',
     tutorialSeen: 'kraken_tutorialSeen',
   };

   export const SCENES = {
     MENU: 'menu',
     LEVEL_INTRO: 'levelIntro',
     SHOW: 'show',
     ATTEMPT: 'attempt',
     RESULT: 'result',
     GAME_OVER: 'gameOver',
   };

   export const ASSET_KEYS = {
     KRAKEN_IDLE: 'kraken-idle',
     KRAKEN_SMASH: 'kraken-smash',
     HOUSE_WOOD: 'house-wood',
     HOUSE_STONE: 'house-stone',
     HOUSE_TOWER: 'house-tower',
     OCEAN: 'ocean',
     SHORE: 'shore',
     BTN_START: 'btn-start',
     PANEL: 'panel',
   };

   export const SFX_KEYS = {
     SPLASH: 'splash',
     SLAM: 'tentacle-slam',
     CRACK: 'wood-crack',
     CHIME: 'success-chime',
     BUZZER: 'error-buzzer',
     CLICK: 'ui-click',
     FANFARE: 'level-fanfare',
     PIP: 'show-pip',
   };

7. Create `src/utils/helpers.js` with:
   - clamp(value, min, max) → number
   - lerp(a, b, t) → number
   - pointInRect(px, py, rect) → boolean (rect = {x,y,w,h})
   - save(key, value) — localStorage.setItem with try/catch
   - load(key, fallback) — localStorage.getItem with JSON.parse and try/catch

8. Create `src/game.js` — the Game class:
   - Constructor receives canvas element.
   - Creates a SceneManager (internal object with scenes Map, current property, methods: register(name, scene), replace(name, data), push(name, data), pop()).
   - Holds references: this.renderer, this.input, this.audio, this.assets (set to null — other agents wire these).
   - Implements fixed-timestep game loop: accumulator pattern, TICK_MS update rate, requestAnimationFrame.
   - Loop calls: this.sceneManager.current.update(TICK_MS) then this.renderer.clear() then this.sceneManager.current.render(this.renderer.ctx, alpha).
   - start() method kicks off the loop.
   - Each scene has access to the game instance via this.game.

9. Create `src/main.js` — minimal bootstrap:
   - Import Game
   - const canvas = document.getElementById('game-canvas');
   - const game = new Game(canvas);
   - Comment placeholders: // TODO: import and register scenes, // TODO: load assets then game.start()

Run `npm install` after creating package.json.

DO NOT create any scene files, entity files, system files (Renderer, Input, Audio, AssetLoader), or logic files. Those are handled by other agents.
```

---

## Agent 1 — Pure Game Logic + Tests

**Launch:** Immediately after Agent 0 finishes.  
**Duration:** ~15 minutes.  
**Files created:** 6 files.  
**Parallel with:** Agents 2, 3, 4.

### Prompt for Agent 1

```
You are building the pure game logic modules for "Kraken Memory-Smash", a browser memory game.

WORKSPACE: /Users/evanrhea/AI_Week_3

Read the files in knowledge/ (especially game-design.md, level-design.md) and plans/ (architecture.md, game_build_plan.md) first to understand the game design and difficulty curve before writing code.

The project is already scaffolded with package.json (vitest installed), vite.config.js, and src/utils/constants.js.

## Rules
- Pure functions only — NO DOM, NO Canvas, NO browser APIs.
- Import constants from '../utils/constants.js' where needed.
- Every function must be exported (named exports).
- Write Vitest tests for every function.

## Files to Create

### 1. `src/logic/sequence.js`

Export generateSequence(length, houseCount):
- Returns an array of `length` random house IDs (0 to houseCount-1).
- No immediate repeats (adjacent elements must differ).
- Uniform distribution across all house IDs.
- If length is 0, return []. If houseCount is 1 and length > 1, throw an Error.

### 2. `src/logic/difficulty.js`

Export getDifficultyConfig(level):
- Returns { houseCount, sequenceLength, showTimeMs, distractors }.
- Follow the canonical difficulty table from knowledge/level-design.md:
  Level 1: { houseCount: 3, sequenceLength: 1, showTimeMs: 1500, distractors: false }
  Level 2: { houseCount: 3, sequenceLength: 2, showTimeMs: 1500, distractors: false }
  Level 3: { houseCount: 4, sequenceLength: 3, showTimeMs: 1200, distractors: false }
  Level 4: { houseCount: 5, sequenceLength: 3, showTimeMs: 1000, distractors: true }
  Level 5: { houseCount: 5, sequenceLength: 4, showTimeMs: 1000, distractors: true }
  Level 6+: { houseCount: 6, sequenceLength: 5, showTimeMs: 800, distractors: true }
- Use clamped formulas, not a lookup table (so it works for any level number).

### 3. `src/logic/scoring.js`

Export calculateScore(level, mistakes, streak):
- Base points = level * 100.
- Mistake penalty = mistakes * 50.
- Streak bonus = streak * 25.
- Final score = Math.max(0, base - penalty + bonus).

Export isNewBestScore(currentTotal, bestScore):
- Returns true if currentTotal > bestScore.

### 4. `src/logic/__tests__/sequence.test.js`

Test generateSequence: correct length, all IDs in range, no immediate repeats, edge cases (length 0, length 1, houseCount 2), throws on houseCount 1 with length > 1.

### 5. `src/logic/__tests__/difficulty.test.js`

Test getDifficultyConfig: Level 1 exact config, monotonic difficulty increase, Level 100 doesn't crash, showTimeMs never below 800.

### 6. `src/logic/__tests__/scoring.test.js`

Test calculateScore: basic calc, never negative, streak bonus, isNewBestScore boolean.

After creating all files, run `npx vitest run` and fix any failures.
```

---

## Agent 2 — Audio System

**Launch:** Immediately after Agent 0 finishes.  
**Duration:** ~15 minutes.  
**Files created:** 2 files.  
**Parallel with:** Agents 1, 3, 4.

### Prompt for Agent 2

```
You are building the audio system for "Kraken Memory-Smash", a browser memory game using the Web Audio API.

WORKSPACE: /Users/evanrhea/AI_Week_3

Read knowledge/sound-design.md and knowledge/audio-implementation.md first for the complete SFX palette, layering rules, loudness guidelines, procedural recipes, and mobile unlock flow. Also read plans/architecture.md §9.

The project is already scaffolded. Import constants from '../utils/constants.js' (exports LS_KEYS and SFX_KEYS).
Import { save, load } from '../utils/helpers.js' for localStorage.

## Files to Create

### 1. `src/systems/Audio.js`

Export class Audio with:

Constructor: Does NOT create AudioContext yet (mobile restriction).

init(): Creates AudioContext (with webkitAudioContext fallback). Creates masterGain node (default 0.7) connected to ctx.destination. Loads audio preferences from localStorage. Calls #unlockMobile().

#unlockMobile(): Adds pointerdown + touchstart listeners (once) that call ctx.resume() if suspended.

Procedural SFX methods (from sound-design.md recipes):
- playChime() — Success: sine C5 (523 Hz) → E5 (659 Hz), 0.3s, exponential gain decay.
- playBuzzer() — Error: square wave 200 Hz, 0.4s, quick gain decay.
- playSlam() — Tentacle slam: sine sweep 80→40 Hz + white noise burst through bandpass, 0.3s.
- playClick() — UI click: sine 1000 Hz, 0.05s, sharp decay.
- playFanfare() — Level complete: rising arpeggio C5→E5→G5, 0.6s.
- playPip() — Show phase highlight: short sine blip at 880 Hz, 0.1s.

File-based SFX:
- async loadSfx(name, url) — fetch, decodeAudioData, store buffer in Map.
- playSfx(name) — BufferSource from stored buffer through masterGain.

Volume controls:
- setVolume(v) — 0.0–1.0, saves to localStorage.
- mute() / unmute() / isMuted() / getVolume().

#createNoiseBuffer(duration) — AudioBuffer filled with random samples.

Follow the loudness guidelines and layering priority from sound-design.md.

### 2. `audio/sfx/.gitkeep`

DO NOT create or modify any other files.
```

---

## Agent 3 — Renderer, Input, Asset Loader & Entities

**Launch:** Immediately after Agent 0 finishes.  
**Duration:** ~20 minutes.  
**Files created:** 7 files.  
**Parallel with:** Agents 1, 2, 4.

### Prompt for Agent 3

```
You are building the rendering pipeline, input handling, asset loading, and game entities for "Kraken Memory-Smash".

WORKSPACE: /Users/evanrhea/AI_Week_3

Read these knowledge files first:
- knowledge/art-direction.md — sprite sheet conventions, naming, animation principles, pixel art rendering
- knowledge/ui-ux.md — canvas sizing, touch targets, screen regions, accessibility
- knowledge/level-design.md — house layout algorithm, responsive positioning
- knowledge/game-design.md — entity behaviour, feedback rules
- plans/architecture.md — §4 Rendering, §6 Entities, §8 Input

Import from '../utils/constants.js' and '../utils/helpers.js'.

## Files to Create

### 1. `src/systems/Renderer.js`
Export class Renderer:
- Constructor takes canvas element. Sets width/height from constants. Gets 2d context. imageSmoothingEnabled = false.
- clear() — fill with #0a1628.
- drawImage(), drawRect(), drawText(), drawHighlight() (strokeRect with shadowBlur glow).
- shake(intensity) — stored offset applied in beginFrame() as ctx.translate, decayed each frame.
- beginFrame() / endFrame() — save/restore with shake.
- resize() — CSS scaling maintaining aspect ratio per ui-ux.md canvas sizing strategy.

### 2. `src/systems/AssetLoader.js`
Export class AssetLoader:
- #cache Map. load(manifest) with Promise.all. Fallback magenta rect on error. get(name). getLoadProgress().

### 3. `src/systems/Input.js`
Export class Input:
- Pointer events (pointerdown, pointerup, pointermove) normalised to game-space coords.
- preventDefault for touch. Subscriber callbacks via onInput(cb).
- Optional keyboard: ArrowKeys, Enter/Space, 'm' for mute.
- destroy() to remove listeners.
- Follow touch target minimums from ui-ux.md.

### 4. `src/entities/House.js`
Export class House:
- Constructor (id, x, y, width=64, height=64).
- Properties: id, position, size, damage (0/1/2), highlighted, hitBox.
- render(ctx, assets) — sprite by damage state, pulsing yellow highlight, coloured rect fallback.
- containsPoint(px, py), smash(), crack(), reset(), setHighlighted(bool).
- Follow the layout algorithm from level-design.md for positioning.

### 5. `src/entities/Kraken.js`
Export class Kraken:
- Constructor (x, y). State machine: idle → aiming (400ms) → smashing (300ms) → recovering (500ms) → idle.
- update(dt) — timer-driven transitions.
- render(ctx, assets) — per-state sprite, placeholder = green circle + tentacle lines.
- aimAt(house), isIdle().

### 6. `src/entities/Effect.js`
Export class Effect:
- Constructor (type, x, y, config). Particle burst or screen shake.
- update(dt), render(ctx), isDone().
- Static factories: Effect.smash(x,y), Effect.success(x,y).

### 7. `src/assets-manifest.json`
Map of asset keys to file paths under /assets/.

DO NOT create scene files, logic files, Audio.js, game.js, main.js, or constants/helpers.
```

---

## Agent 4 — Assets, Docs & Static Files

**Launch:** Immediately after Agent 0 finishes (or simultaneously).  
**Duration:** ~10 minutes.  
**Files created:** 12+ files.  
**Parallel with:** Agents 1, 2, 3.

### Prompt for Agent 4

```
You are creating placeholder assets, documentation, and static files for "Kraken Memory-Smash".

WORKSPACE: /Users/evanrhea/AI_Week_3

Read knowledge/art-direction.md for asset naming conventions, sprite sheet specs, and directory structure.
Read knowledge/legal-attribution.md for CREDITS.md template format.

## Tasks

### 1. Create directory structure with .gitkeep files:
- assets/sprites/.gitkeep
- assets/tiles/.gitkeep
- assets/ui/.gitkeep
- assets/effects/.gitkeep
- audio/sfx/.gitkeep
- audio/music/.gitkeep

### 2. Create `plans/asset_requirements.md`
Document every needed asset with: Asset Key, File Path, Dimensions, Frames, Description.
Include pixel art style notes per art-direction.md. Reference 8bitcn.com.

### 3. Create `CREDITS.md`
Attribution template tables for Visual Assets, Audio, Fonts, and Tools per the legal-attribution knowledge file.

### 4. Create `README.md`
Project title + description, setup (npm install, npm run dev, npm run build), how to play (3-4 bullets), project structure overview, credits link, Licence: MIT.

DO NOT create or modify any source code files in src/.
```

---

## Agent 5 — Scenes + Final Integration

**Launch:** After Agents 0–3 have all finished.  
**Duration:** ~25 minutes.  
**Files created/modified:** 7 files.

### Prompt for Agent 5

```
You are building all game scenes and wiring the final integration for "Kraken Memory-Smash".

WORKSPACE: /Users/evanrhea/AI_Week_3

IMPORTANT: Read ALL of these files first before writing any code:
- knowledge/game-design.md — core loop, teaching framing, feedback language, design pillars
- knowledge/level-design.md — house layout algorithm, show phase pacing, difficulty table
- knowledge/ui-ux.md — screen regions, touch targets, onboarding flow, readability
- knowledge/sound-design.md — which SFX to trigger at which moments, layering rules
- plans/architecture.md — §5 game architecture, §7 memory-game logic, all scene descriptions

The project has these modules already built by other agents:
- src/game.js — Game class with SceneManager, game loop
- src/utils/constants.js — SCENES, LS_KEYS, CANVAS_WIDTH/HEIGHT, TICK_MS, MAX_MISTAKES, ASSET_KEYS, SFX_KEYS
- src/utils/helpers.js — clamp, lerp, pointInRect, save, load
- src/logic/sequence.js — generateSequence(length, houseCount)
- src/logic/difficulty.js — getDifficultyConfig(level)
- src/logic/scoring.js — calculateScore(level, mistakes, streak), isNewBestScore(current, best)
- src/systems/Renderer.js — Renderer class (clear, drawRect, drawText, drawHighlight, shake, beginFrame, endFrame)
- src/systems/Input.js — Input class (onInput callback receives {type, x, y})
- src/systems/Audio.js — Audio class (playChime, playBuzzer, playSlam, playClick, playFanfare, playPip, playSfx, mute, unmute, setVolume)
- src/systems/AssetLoader.js — AssetLoader class (load(manifest), get(name))
- src/entities/House.js — House class (id, position, damage, highlighted, containsPoint, smash, crack, reset, setHighlighted, render)
- src/entities/Kraken.js — Kraken class (state, aimAt(house), isIdle, update(dt), render)
- src/entities/Effect.js — Effect class (update(dt), render(ctx), isDone, Effect.smash(x,y), Effect.success(x,y))

Each scene accesses this.game for: sceneManager, renderer, input, audio, assets.
Scene interface: enter(data), exit(), update(dt), render(ctx, alpha), onInput(event).
Round state: { level, sequenceLength, sequence, currentIndex, score, mistakes, bestScore }.

## Files to Create

### 1. `src/scenes/MenuScene.js`
- Title "KRAKEN MEMORY-SMASH" (large pixel font). Best score from localStorage.
- "CLICK TO START" area. Mute toggle top-right.
- Use teaching framing text from game-design.md.
- On click → LEVEL_INTRO { level: 1, score: 0, bestScore }.

### 2. `src/scenes/LevelIntroScene.js`
- "LEVEL {N}" + difficulty info (getDifficultyConfig).
- Teaching text: "Show the Kraken N houses!" per game-design.md.
- Auto-advance after 2000ms or on click → SHOW scene.

### 3. `src/scenes/ShowScene.js`
- Create houses using layout algorithm from level-design.md (responsive positioning function).
- Create Kraken centered in bottom zone per ui-ux.md screen regions.
- Iterate sequence: highlight + playPip each target for showTimeMs, 300ms gap.
- Teaching text: "Watch carefully!" per game-design.md.
- After all shown → ATTEMPT with round state.

### 4. `src/scenes/AttemptScene.js`
- Render houses + Kraken. Text: "Now tap them in order!"
- On click: find house, Kraken.aimAt(). When Kraken returns idle:
  - Correct → playChime, Effect.success, increment index, add score. "The Kraken remembered!"
  - Wrong → playBuzzer, flash correct house, increment mistakes. "Oops! The Kraken got confused."
  - Follow sound layering rules from sound-design.md (slam + crack + chime staggered).
  - mistakes >= MAX_MISTAKES → RESULT { success: false }.
  - currentIndex >= sequence.length → RESULT { success: true }.

### 5. `src/scenes/ResultScene.js`
- Success: "The Kraken learned well! Level N complete." + playFanfare. Click → LEVEL_INTRO (level+1).
- Failure: "The Kraken is confused. Try again!" Click → LEVEL_INTRO (same level).
- Check/save best score.

### 6. `src/scenes/GameOverScene.js`
- "The Kraken is tired. Your score: X". Final + best score. Click → MENU.

### 7. Update `src/main.js` — wire everything:
- Import and instantiate Game, Renderer, Input, Audio, AssetLoader, all scenes.
- Register scenes, init audio, load assets, start at MENU.

Verify `npm run dev` launches with menu visible and game playable through level 1.
```

---

## Quick Reference: Launch Order

| Step | Agent(s) | Parallel? | Wait for |
|------|----------|-----------|----------|
| 1 | **Agent 0** | Solo | — |
| 2 | **Agents 1 + 2 + 3 + 4** | All 4 in parallel | Agent 0 done |
| 3 | **Agent 5** | Solo | Agents 0–3 done |

**Total wall-clock time with parallelism: ~45 min** (vs ~90 min sequential).
