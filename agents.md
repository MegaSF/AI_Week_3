# Agents — Kraken Memory-Smash

> **This file is the master instruction set for all coding agents working on this project.**
> Read this file FIRST before writing any code. It tells you where to find every piece of context you need and establishes critical constraints.

---

## 1. Mandatory Pre-Read: The Knowledge Base

This project has an extensive knowledge base that defines *how* and *why* every system works. **You MUST read the relevant knowledge files before implementing anything.** Do not guess, infer, or use generic patterns — the knowledge files contain project-specific decisions, recipes, pitfalls, and checklists that override general best practices.

### Knowledge File Inventory

| File | What It Tells You | Read Before Implementing… |
|------|-------------------|---------------------------|
| [`knowledge/index.md`](knowledge/index.md) | Master index mapping architecture sections → knowledge files. Start here. | Anything — it's the routing table. |
| [`knowledge/game-design.md`](knowledge/game-design.md) | Core loop, design pillars, teaching framing ("train the Kraken"), feedback language, difficulty philosophy. | Scenes, UI text, game flow, feedback triggers. |
| [`knowledge/level-design.md`](knowledge/level-design.md) | Canonical difficulty table, house layout algorithm (responsive positioning), pacing rules, replayability. | `ShowScene`, `AttemptScene`, `difficulty.js`, `House` layout. |
| [`knowledge/ui-ux.md`](knowledge/ui-ux.md) | Mobile-first layout, canvas sizing (480×720 logical, 2:3 ratio), screen regions, touch targets (48px min), onboarding flow, accessibility. | `Renderer`, `Input`, all scenes, HUD, menus. |
| [`knowledge/art-direction.md`](knowledge/art-direction.md) | Pixel art style, 8bitcn.com integration, asset naming (kebab-case), sprite sheet conventions (512×512 max), animation principles. | `AssetLoader`, entity rendering, sprite maps, `CREDITS.md`. |
| [`knowledge/sound-design.md`](knowledge/sound-design.md) | SFX palette (8 sounds), sonic feedback rules, layering priorities, loudness guidelines, procedural SFX recipes, mobile audio unlock flow. | `Audio` system, scene sound triggers, mixing. |
| [`knowledge/sound-design-implementation.md`](knowledge/sound-design-implementation.md) | Web Audio API patterns, AudioContext lifecycle, procedural synthesis code, `.wav` loading, gain node architecture, volume/mute persistence. | `Audio.js` module implementation. |
| [`knowledge/music-design.md`](knowledge/music-design.md) | Procedural melody engine, multi-song support (menu/gameplay/level-complete/game-over/boss), cross-fade transitions, drum synthesis, BPM scheduling. | `MusicEngine.js`, scene transitions with music. |
| [`knowledge/web-architecture.md`](knowledge/web-architecture.md) | Game loop (fixed timestep), scene/state machine, module dependency graph, coupling rules, asset pipeline, npm scripts, Vite config. | `Game`, `SceneManager`, module boundaries, build config. |
| [`knowledge/mobile-and-performance.md`](knowledge/mobile-and-performance.md) | Performance budgets (60fps, <50KB JS, <500KB assets), mobile input normalisation, viewport/orientation, battery-conscious patterns. | Everything — these budgets are hard limits. |
| [`knowledge/testing-and-debugging.md`](knowledge/testing-and-debugging.md) | Manual QA checklist, Vitest test patterns, cross-browser matrix, debug overlay, error handling strategy. | Tests, debug aids, CI/CD. |
| [`knowledge/legal-attribution.md`](knowledge/legal-attribution.md) | Licence whitelist, attribution workflow, `CREDITS.md` template, font licensing (OFL). | Any time you add an external asset or dependency. |

### How To Use the Knowledge Base

1. **Before starting any task** — identify which knowledge files are relevant using the table above or `knowledge/index.md`.
2. **Read the full file** — don't skim. The Decisions & Defaults section contains canonical choices. The Pitfalls section lists gotchas that will waste your time if ignored. The Checklists section tells you how to verify your work.
3. **Follow the recipes exactly** — procedural SFX, house layout algorithms, difficulty curves, and canvas sizing all have specific implementations in the knowledge files. Use them.
4. **When two files disagree** — the more specific file wins (e.g., `sound-design-implementation.md` overrides `sound-design.md` on *how* to implement a sound).

---

## 2. Plan Files

These files define *what* to build and in what order:

| File | Purpose |
|------|---------|
| [`plans/architecture.md`](plans/architecture.md) | Full architecture document — the single source of truth for game structure, tech stack, entities, scenes, and milestones. |
| [`plans/game_build_plan.md`](plans/game_build_plan.md) | Phase-by-phase implementation roadmap (scaffolding → engine → entities → scenes → audio → polish). |
| [`plans/parallel_agents_plan.md`](plans/parallel_agents_plan.md) | Multi-agent execution plan with dependency graph, shared contracts, and per-agent prompts. |
| [`plans/architecture_doc_plan.md`](plans/architecture_doc_plan.md) | Plan for the architecture document itself. |
| [`plans/asset_and_audio_plan.md`](plans/asset_and_audio_plan.md) | Asset requirements and audio implementation plan. |
| [`plans/testing_and_qa_plan.md`](plans/testing_and_qa_plan.md) | Testing strategy and QA milestones. |

---

## 3. Critical Constraint: NO `.wav` Files — Generate ALL Audio in JavaScript

**There are no pre-recorded `.wav` audio files in this project. Do not expect them, do not reference external `.wav` URLs, and do not create placeholder `.wav` loading code that will silently fail.**

### What To Do Instead

Every sound in the game — SFX and music — must be **generated procedurally at runtime** using the **Web Audio API**. The knowledge files already contain exact recipes for this. Here is your mandate:

#### All 8 SFX — Procedural Only

| Sound | Recipe Source | Approach |
|-------|-------------|----------|
| **Splash** | `sound-design.md` originally said `.wav` — **override**: generate procedurally | White noise burst (bandpass 200–600 Hz, 0.4s) + sine sweep 300→100 Hz for a water-like splash |
| **Tentacle Slam** | `sound-design.md` + `sound-design-implementation.md` | Sine sweep 80→40 Hz + white noise burst through bandpass (100–300 Hz), 0.15s each |
| **Wood Crack** | `sound-design.md` originally said `.wav` — **override**: generate procedurally | Short noise burst (bandpass 1000–4000 Hz, 0.05s) + sine pop at 150 Hz (0.02s) for a snappy crack |
| **Success Chime** | `sound-design.md` recipe | Sine C5 (523 Hz) → E5 (659 Hz) sweep, 0.3s, gain ramp to 0 |
| **Error Buzzer** | `sound-design.md` recipe | Square wave 200 Hz, 0.4s, exponential gain decay |
| **UI Click** | `sound-design.md` recipe | Sine 1000 Hz, 0.05s, sharp gain decay |
| **Level Fanfare** | `sound-design.md` recipe | Three staggered sines: C5 (t=0), E5 (t=0.15s), G5 (t=0.3s), 0.6s total |
| **Show Pip** | `sound-design.md` recipe | Sine 800 Hz, 0.1s, gain 0.2→0 |

#### Option B: Generate `.wav` Buffers in Code (If You're Feeling Adventurous)

Instead of oscillators, you can **programmatically create `AudioBuffer` objects** that represent the sounds as raw PCM data. This is functionally equivalent to having a `.wav` file but generated entirely in JS:

```js
function createWavBuffer(ctx, duration, generatorFn) {
  const sampleRate = ctx.sampleRate;
  const length = Math.ceil(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  generatorFn(data, sampleRate, length);
  return buffer;
}

// Example: generate a "wood crack" as a buffer
const woodCrack = createWavBuffer(ctx, 0.2, (data, sr, len) => {
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    // Filtered noise burst with sharp attack and fast decay
    const noise = Math.random() * 2 - 1;
    const envelope = Math.exp(-t * 30); // fast decay
    const tone = Math.sin(2 * Math.PI * 150 * t) * Math.exp(-t * 50);
    data[i] = (noise * 0.6 + tone * 0.4) * envelope;
  }
});
```

This approach gives you replayable `AudioBufferSourceNode`s with zero network requests.

#### Music — Fully Procedural

All music tracks (menu, gameplay, level complete, game over, boss) are generated via the `MusicEngine` described in `knowledge/music-design.md`. This system uses scheduled `OscillatorNode`s for melodies and programmatic `AudioBuffer` noise for drums. **No audio files needed.**

#### Summary of Audio Rules

- ✅ `OscillatorNode` + `GainNode` for tonal SFX (chime, buzzer, click, pip, fanfare)
- ✅ Noise buffers via `createBuffer()` + random data for textured SFX (slam, crack, splash)
- ✅ Procedural `AudioBuffer` generation for pre-baked sound buffers (wood crack, splash)
- ✅ `MusicEngine` with scheduled oscillators for all music tracks
- ❌ **No `.wav` file loading** — remove or skip any `fetch()` + `decodeAudioData()` paths for SFX
- ❌ **No `<audio>` elements** — latency is too high
- ❌ **No Howler.js or other audio libraries** — zero runtime dependencies

If you encounter knowledge file text that references `.wav` files (e.g., `splash.wav`, `wood-crack.wav`), **replace that approach with procedural generation**. The recipes above and in the knowledge files give you everything you need.

---

## 4. Key Architecture Decisions (Quick Reference)

These are settled. Do not deviate without updating all affected files.

| Decision | Default | Source |
|----------|---------|--------|
| Rendering engine | Canvas 2D | `knowledge/index.md`, `plans/architecture.md` §4 |
| Audio engine | Web Audio API (no libraries) | `knowledge/sound-design-implementation.md` |
| Audio assets | **100% procedural — no `.wav` files** | **This file (agents.md)** |
| Bundler | Vite | `knowledge/web-architecture.md` |
| Test runner | Vitest | `knowledge/testing-and-debugging.md` |
| Runtime dependencies | **Zero** (pure browser APIs) | `plans/architecture.md` §3 |
| Persistence | localStorage only | `knowledge/web-architecture.md` |
| Asset source | 8bitcn.com pixel art | `knowledge/art-direction.md` |
| JS bundle size | < 50 KB minified | `knowledge/mobile-and-performance.md` |
| Total asset size | < 500 KB | `knowledge/mobile-and-performance.md` |
| Frame rate target | 60 fps (never below 30) | `knowledge/mobile-and-performance.md` |
| Canvas logical size | 480 × 720 (portrait, 2:3) | `knowledge/ui-ux.md` |
| Master volume default | 0.7 (70%) | `knowledge/sound-design.md` |
| Max concurrent sounds | 3 within 200 ms window | `knowledge/sound-design.md` |

---

## 5. Module Dependency Rules

From `knowledge/web-architecture.md` — these are hard rules:

- **`Game`** owns all systems (`Renderer`, `Input`, `Audio`, `AssetLoader`) and the `SceneManager`.
- **Scenes** receive system references via `enter(data)` or constructor. Scenes **never import systems directly**.
- **Logic modules** (`sequence.js`, `difficulty.js`, `scoring.js`) are **pure functions** — no side effects, no DOM, no browser APIs.
- **Entity classes** (`Kraken`, `House`, `Effect`) hold state and rendering logic but do not reference systems.
- No circular imports. The dependency graph flows downward only.

---

## 6. File Naming & Code Style

- **Files**: kebab-case for assets (`kraken-idle.png`), PascalCase for classes (`MenuScene.js`), camelCase for modules (`scoring.js`).
- **Exports**: Named exports only (no default exports) for logic modules. Class exports for systems and entities.
- **Format**: Prettier with `singleQuote: true`, `semi: true`, `trailingComma: 'es5'`.
- **Lint**: ESLint flat config, ES2022, browser globals.

---

## 7. Agent Workflow Checklist

Every time you start a task:

- [ ] Read `agents.md` (this file) for constraints and quick reference
- [ ] Read `knowledge/index.md` to identify relevant knowledge files
- [ ] Read the relevant knowledge files **in full** (Decisions, Guidelines, Pitfalls, Checklists)
- [ ] Read the relevant plan file for implementation order
- [ ] Implement following the knowledge file patterns and recipes
- [ ] **Generate all audio procedurally — no `.wav` files**
- [ ] Verify against the knowledge file checklists
- [ ] Run `npm run lint` and `npm test` if applicable
- [ ] Do not introduce runtime dependencies (zero-dep policy)
