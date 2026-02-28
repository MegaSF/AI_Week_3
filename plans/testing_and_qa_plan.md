# Plan: Testing & QA

> Covers manual testing, automated unit tests, cross-browser checks, and performance benchmarks.

---

## 1. Manual Test Checklist

Run through every item before each milestone is considered complete.

### Core Gameplay

- [ ] **Menu** — Start button loads level 1.
- [ ] **Show phase** — All target houses highlight in correct order with visible animation.
- [ ] **Attempt phase** — Clicking a house triggers Kraken smash animation.
- [ ] **Correct answer** — Score increments, success SFX plays, smash effect visible.
- [ ] **Wrong answer** — Error SFX plays, correct house is revealed, option to retry or continue.
- [ ] **Level progression** — Completing a round advances to next level with increased difficulty.
- [ ] **Game over / win** — Final screen shows score, best score, "Play Again" button.

### Input

- [ ] **Mouse click** — Houses respond to click on desktop.
- [ ] **Touch tap** — Houses respond to tap on mobile.
- [ ] **Keyboard** (if implemented) — Arrow keys navigate houses, Enter selects.
- [ ] **No accidental double-tap** — Debounce prevents double input.

### Audio

- [ ] **SFX play** — Each of the 5+ sounds triggers at correct moment.
- [ ] **Mute toggle** — Silences all audio; unmute restores.
- [ ] **Volume slider** — Audible difference between 0%, 50%, 100%.
- [ ] **Mobile autoplay** — Audio works after first user interaction (no silent game).

### Visuals

- [ ] **Sprites load** — All sprites visible (no broken images or blank rects in final build).
- [ ] **Fallback art** — If an asset fails, coloured placeholder appears (dev mode).
- [ ] **Responsive** — Canvas scales correctly on resize / orientation change.
- [ ] **60 fps** — No visible stutter during animations (spot-check with DevTools).

### Persistence

- [ ] **Best score saved** — Close & reopen browser, best score persists.
- [ ] **Level unlock saved** — Highest reached level persists.
- [ ] **Clear data** — Clearing localStorage resets progress (expected behaviour).

---

## 2. Automated Unit Tests

Use **Vitest** (already in dev deps via Vite ecosystem).

### Test Files

| File | Module under test | Key cases |
|------|-------------------|-----------|
| `src/logic/sequence.test.js` | `sequence.js` | Generates correct length; no immediate repeats; all IDs within range |
| `src/logic/scoring.test.js` | `scoring.js` | Base score calc; streak bonus; no negative score |
| `src/logic/difficulty.test.js` | `difficulty.js` | Returns valid config per level; difficulty increases monotonically |

### Example Test (sequence)

```js
import { describe, it, expect } from 'vitest';
import { generateSequence } from './sequence.js';

describe('generateSequence', () => {
  it('returns array of requested length', () => {
    const seq = generateSequence(4, 5); // 4 targets, 5 houses
    expect(seq).toHaveLength(4);
  });

  it('all IDs are within house count', () => {
    const seq = generateSequence(10, 3);
    seq.forEach(id => expect(id).toBeGreaterThanOrEqual(0) && expect(id).toBeLessThan(3));
  });

  it('no immediate repeats', () => {
    const seq = generateSequence(20, 4);
    for (let i = 1; i < seq.length; i++) {
      expect(seq[i]).not.toBe(seq[i - 1]);
    }
  });
});
```

### npm Script

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

---

## 3. Cross-Browser Testing

| Browser | Platform | Priority |
|---------|----------|----------|
| Chrome 120+ | Desktop | 🟢 Must pass |
| Firefox 120+ | Desktop | 🟢 Must pass |
| Safari 17+ | Desktop (macOS) | 🟡 Should pass |
| Chrome | Android (recent) | 🟢 Must pass |
| Safari | iOS 17+ | 🟡 Should pass |
| Edge | Desktop | 🟡 Should pass |

### What to check per browser

- Canvas renders correctly.
- Audio plays after first interaction.
- Touch input works (mobile).
- localStorage read/write works.
- No console errors.

---

## 4. Performance Benchmarks

| Metric | Target | How to measure |
|--------|--------|----------------|
| Frame rate | ≥ 55 fps sustained | Chrome DevTools → Performance → FPS meter |
| First paint | < 2 s on 3G | Lighthouse → Performance |
| Asset total size | < 500 KB (uncompressed) | `du -sh dist/` |
| JS bundle size | < 50 KB (minified) | Vite build output |
| Memory | < 50 MB heap | DevTools → Memory → Heap snapshot |

---

## 5. Debugging Tips

- **Canvas inspector**: Firefox has a built-in Canvas debugger (about:debugging).
- **Audio debug**: Log `AudioContext.state` and buffer decode results.
- **State logging**: Add a `DEBUG` constant; when true, overlay current scene/state on canvas.
- **Slow-mo mode**: Halve the tick rate to observe animations frame by frame.
- **Hot reload**: Vite HMR preserves state for quick iteration on visuals.

---

## 6. Regression Test Triggers

Re-run the full checklist when:

- A new sprite / audio asset is integrated.
- The difficulty curve is adjusted.
- The game loop or scene manager is refactored.
- A new browser target is added.
- Any localStorage schema change.
