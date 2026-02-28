---
connects_to:
  - ../plans/architecture.md
purpose: "Define the test plan, device testing matrix, performance profiling workflow, error handling strategy, and debugging aids for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Testing & Debugging Knowledge

## Summary

This file defines how to test and debug Kraken Memory-Smash across all target platforms. It covers the manual QA checklist (run before each milestone), the automated unit test strategy (Vitest), the cross-browser/device testing matrix, performance profiling techniques, and the in-game debug overlay. The goal is to catch bugs early and ship with confidence.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §12 Testing & Debugging — Manual Checklist | Expands the 10-item checklist into a comprehensive QA plan |
| §12 Testing & Debugging — Unit Tests | Defines test file structure, coverage targets, and test patterns |
| §12 Testing & Debugging — Debug Aids | Implementation details for debug overlay and logging |
| §3 Tech Stack & Tooling — Vitest | Test runner configuration and npm script integration |
| §13 Milestones | Maps testing activities to milestone gates |

---

## Guidelines

### Manual QA Checklist (Full Version)

Run this checklist before each milestone delivery:

#### Gameplay
- [ ] Menu → Start loads Level 1
- [ ] Level Intro displays correct level number and house count
- [ ] Show Phase highlights correct houses in correct order
- [ ] Show Phase timing matches difficulty configuration
- [ ] Clicking correct house → score + SFX + smash animation
- [ ] Clicking wrong house → error SFX + correct house revealed
- [ ] 2 mistakes → round fails → Result scene
- [ ] All correct → Level Complete scene
- [ ] Level progresses after completion
- [ ] Difficulty visibly increases (more houses, longer sequences)
- [ ] Game Over screen shows after max retries
- [ ] "Play Again" resets everything correctly

#### Input
- [ ] Mouse click works (desktop)
- [ ] Touch tap works (mobile)
- [ ] Keyboard navigation works (arrow keys + Enter)
- [ ] No double-tap zoom on mobile
- [ ] No scroll/pan on mobile during gameplay
- [ ] Pointer events normalise correctly to canvas coordinates
- [ ] Input is blocked during Kraken animation

#### Audio
- [ ] All 8 SFX trigger at correct events
- [ ] Audio unlocks on first interaction (mobile)
- [ ] Mute toggle works
- [ ] Unmute restores previous volume
- [ ] Audio preferences persist across refresh
- [ ] No audio clicks/pops

#### Visuals
- [ ] Pixel art renders crisply (no blur)
- [ ] Canvas scales correctly on window resize
- [ ] Canvas scales correctly on orientation change
- [ ] Highlight ring pulses during Show Phase
- [ ] Particles emit on correct smash
- [ ] Screen shake on correct smash
- [ ] HUD is readable against all backgrounds
- [ ] No visual glitches during scene transitions

#### Persistence
- [ ] Best score saves to localStorage
- [ ] Best score loads on game start
- [ ] Clearing localStorage resets all data
- [ ] Game works in private/incognito browsing (no crash)

### Automated Unit Tests (Vitest)

#### Test File Structure

```
src/
├── logic/
│   ├── sequence.js
│   ├── sequence.test.js
│   ├── difficulty.js
│   ├── difficulty.test.js
│   ├── scoring.js
│   └── scoring.test.js
└── utils/
    ├── helpers.js
    └── helpers.test.js
```

#### Test Patterns

**Pure function tests** (logic modules):

```js
// sequence.test.js
import { describe, it, expect } from 'vitest';
import { generateSequence } from './sequence.js';

describe('generateSequence', () => {
  it('returns correct length', () => {
    const seq = generateSequence(4, 6);
    expect(seq).toHaveLength(4);
  });

  it('all values in range [0, houseCount)', () => {
    const seq = generateSequence(5, 6);
    seq.forEach(id => {
      expect(id).toBeGreaterThanOrEqual(0);
      expect(id).toBeLessThan(6);
    });
  });

  it('no immediate repeats', () => {
    // Run multiple trials for statistical confidence
    for (let trial = 0; trial < 200; trial++) {
      const seq = generateSequence(5, 6);
      for (let i = 1; i < seq.length; i++) {
        expect(seq[i]).not.toBe(seq[i - 1]);
      }
    }
  });

  it('handles edge case: length 1', () => {
    const seq = generateSequence(1, 3);
    expect(seq).toHaveLength(1);
    expect(seq[0]).toBeGreaterThanOrEqual(0);
    expect(seq[0]).toBeLessThan(3);
  });
});
```

```js
// scoring.test.js
import { describe, it, expect } from 'vitest';
import { calcScore } from './scoring.js';

describe('calcScore', () => {
  it('returns base score for level 1 with no streak', () => {
    const score = calcScore({ level: 1, consecutiveCorrect: 0 });
    expect(score).toBe(100); // (100 + 0) * 1.0
  });

  it('applies streak bonus', () => {
    const score = calcScore({ level: 1, consecutiveCorrect: 3 });
    expect(score).toBe(175); // (100 + 75) * 1.0
  });

  it('applies level multiplier', () => {
    const score = calcScore({ level: 3, consecutiveCorrect: 0 });
    expect(score).toBe(200); // (100 + 0) * 2.0
  });

  it('score is never negative', () => {
    const score = calcScore({ level: 1, consecutiveCorrect: 0 });
    expect(score).toBeGreaterThanOrEqual(0);
  });
});
```

```js
// difficulty.test.js
import { describe, it, expect } from 'vitest';
import { getDifficultyConfig } from './difficulty.js';

describe('getDifficultyConfig', () => {
  it('level 1 has 3 houses and sequence of 1', () => {
    const config = getDifficultyConfig(1);
    expect(config.houseCount).toBe(3);
    expect(config.sequenceLength).toBe(2); // min(1+1, 5) = 2
  });

  it('house count caps at 6', () => {
    const config = getDifficultyConfig(10);
    expect(config.houseCount).toBeLessThanOrEqual(6);
  });

  it('show time floors at 800ms', () => {
    const config = getDifficultyConfig(20);
    expect(config.showTimeMs).toBeGreaterThanOrEqual(800);
  });

  it('difficulty monotonically increases', () => {
    for (let level = 2; level <= 10; level++) {
      const prev = getDifficultyConfig(level - 1);
      const curr = getDifficultyConfig(level);
      // At least one axis should increase (or stay same)
      const harder = curr.houseCount >= prev.houseCount
                  && curr.sequenceLength >= prev.sequenceLength
                  && curr.showTimeMs <= prev.showTimeMs;
      expect(harder).toBe(true);
    }
  });
});
```

#### Coverage Targets

| Module | Target Coverage | Rationale |
|--------|----------------|-----------|
| `sequence.js` | 100% | Core logic, easily testable |
| `scoring.js` | 100% | Core logic, easily testable |
| `difficulty.js` | 100% | Core logic, easily testable |
| `helpers.js` | 80% | Utility functions, some may be trivial |
| Scene classes | 0% (manual testing) | Hard to unit test canvas rendering |
| System classes | 0% (manual testing) | Depend on browser APIs |

### Cross-Browser / Device Testing Matrix

| Browser | Platform | Priority | Notes |
|---------|----------|----------|-------|
| Chrome (latest) | Desktop | P0 | Primary dev browser |
| Chrome (latest) | Android | P0 | Most common mobile browser |
| Safari (latest) | iOS | P0 | Required for iPhone users |
| Firefox (latest) | Desktop | P1 | Secondary desktop browser |
| Safari (latest) | macOS | P1 | Secondary desktop browser |
| Edge (latest) | Desktop | P2 | Chromium-based, should just work |
| Samsung Internet | Android | P2 | Popular on Samsung devices |

**P0** = Must work, test every milestone.
**P1** = Should work, test before ship.
**P2** = Nice to have, test if time allows.

### Performance Profiling Workflow

1. **Open Chrome DevTools → Performance tab**.
2. Click Record, play through 2 levels, stop recording.
3. Check:
   - **Frame chart**: All frames ≤ 16.67 ms? (Green = good, yellow = warning, red = jank)
   - **Main thread**: Any long tasks > 50 ms?
   - **GC events**: Frequent garbage collections?
4. **CPU throttle to 4×** and repeat — simulates mid-range mobile.
5. **Memory tab**: Take heap snapshot, play 5 levels, take another snapshot. Diff should show no unbounded growth.

### Debug Overlay

When `DEBUG = true` in `constants.js`, render an overlay on the canvas:

```js
function drawDebugOverlay(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, 200, 120);
  ctx.fillStyle = '#00ff00';
  ctx.font = '10px monospace';

  const lines = [
    `FPS: ${game.fps.toFixed(1)}`,
    `Scene: ${game.sceneManager.current?.constructor.name}`,
    `Entities: ${game.sceneManager.current?.entityCount ?? 0}`,
    `Draw calls: ${game.renderer.drawCallCount}`,
    `Particles: ${game.particlePool?.active.length ?? 0}`,
    `Audio state: ${game.audio.context.state}`,
  ];

  lines.forEach((line, i) => {
    ctx.fillText(line, 4, 14 + i * 16);
  });
  ctx.restore();
}
```

### Error Handling Strategy

- **Asset load failures**: Log warning, use magenta fallback. Never throw.
- **Audio failures**: Log warning, continue silently. Never throw.
- **localStorage failures**: Log warning, return fallback value. Never throw.
- **Unknown scene name**: Log error, stay on current scene. Never crash.
- **Unhandled exceptions**: Add global `window.onerror` handler that logs to console but doesn't crash the game loop.

```js
window.onerror = (msg, source, line, col, error) => {
  console.error('Global error:', { msg, source, line, col, error });
  // Don't re-throw — keep the game running if possible
};

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  event.preventDefault(); // prevent default browser error
});
```

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Test runner | Vitest | Integrates with Vite, fast, native ESM |
| Test location | Co-located with source (`*.test.js` next to `*.js`) | Easy to find; Vitest auto-discovers |
| Manual testing | Full checklist per milestone | Canvas rendering can't be unit tested |
| Debug overlay | Off by default, toggled via `DEBUG` constant | Available for development; hidden in production |
| Error handling | Log + fallback, never crash | A crashed game is worse than a missing sound |
| Performance testing | Chrome DevTools, CPU throttle 4× | Simulates mid-range mobile without needing a device |

---

## Pitfalls

1. **Skipping mobile testing** — "It works on my laptop" is not enough. Test on real mobile devices or emulated mobile in Chrome DevTools.
2. **Not testing audio on mobile** — Audio unlock failures are invisible on desktop. Always test the first-interaction unlock on a real phone.
3. **Tests that depend on randomness** — `generateSequence` uses `Math.random()`. Run randomness-dependent tests multiple times (200+ trials) for statistical confidence.
4. **Testing game logic through the canvas** — Don't try to assert pixel colours. Keep logic in pure modules and test those directly.
5. **No error boundaries** — A single uncaught exception kills the game loop. The global error handler must prevent this.
6. **Debug overlay in production** — Ensure `DEBUG` is `false` in production builds. Consider using Vite's `import.meta.env.DEV` instead of a manual flag.

---

## Checklists

### Test Infrastructure Setup
- [ ] Vitest installed and configured
- [ ] `npm test` runs all tests and exits
- [ ] `npm run test:watch` runs in watch mode
- [ ] Test files co-located with source files
- [ ] At least one test passes (smoke test)

### Unit Test Coverage
- [ ] `sequence.test.js` covers: correct length, value range, no repeats, edge cases
- [ ] `scoring.test.js` covers: base score, streak bonus, level multiplier, non-negative
- [ ] `difficulty.test.js` covers: per-level config, caps, monotonic increase
- [ ] All tests pass on `npm test`

### Cross-Browser QA
- [ ] Chrome Desktop: full checklist pass
- [ ] Chrome Android: full checklist pass
- [ ] Safari iOS: full checklist pass
- [ ] Firefox Desktop: gameplay + audio pass
- [ ] Safari macOS: gameplay pass

### Pre-Ship QA
- [ ] Full manual checklist passed on all P0 browsers
- [ ] All unit tests pass
- [ ] Performance profiling shows steady 60 fps on desktop
- [ ] Performance profiling shows ≥ 30 fps on throttled CPU (4×)
- [ ] No memory leaks over 5 levels (heap snapshot diff)
- [ ] `DEBUG` flag is `false` in production build
- [ ] Error handlers are in place (onerror, unhandledrejection)

---

## Mini Examples

### Vitest configuration

```js
// vitest.config.js (or in vite.config.js)
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.js'],
    environment: 'node', // logic modules don't need DOM
  },
});
```

### FPS counter for debug overlay

```js
class FPSCounter {
  #frames = 0;
  #lastTime = performance.now();
  fps = 60;

  tick() {
    this.#frames++;
    const now = performance.now();
    if (now - this.#lastTime >= 1000) {
      this.fps = this.#frames;
      this.#frames = 0;
      this.#lastTime = now;
    }
  }
}
```

### Console logging for scene transitions

```js
// In SceneManager.replace()
replace(name, data) {
  if (DEBUG) {
    console.log(`[Scene] ${this.#current?.constructor.name || 'null'} → ${name}`, data);
  }
  // ... actual transition logic
}
```
