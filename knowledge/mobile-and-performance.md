---
connects_to:
  - ../plans/architecture.md
purpose: "Define mobile constraints, orientation handling, input normalisation, memory budgets, performance targets, and battery-conscious patterns for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Mobile & Performance Knowledge

## Summary

Kraken Memory-Smash must run smoothly on mid-range mobile devices. This file defines the performance budgets, mobile-specific constraints (touch input, orientation, viewport, audio unlock), and optimisation strategies that keep the game at 60 fps with minimal battery drain. It complements `web-architecture.md` (game loop) and `ui-ux.md` (layout).

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §8 Input Handling | Mobile touch normalisation, pointer events, viewport scaling |
| §11 Performance Considerations | Frame rate targets, draw call budgets, memory limits, asset size budgets |
| §4 Rendering Approach | Canvas scaling, `image-rendering: pixelated`, offscreen canvas |
| §3 Tech Stack & Tooling | Build output size budget, Vite tree-shaking |

---

## Guidelines

### Performance Budgets

| Metric | Budget | How to Measure |
|--------|--------|---------------|
| Frame rate | 60 fps (never below 30) | Chrome DevTools Performance tab |
| Frame time | ≤ 16.67 ms per frame | `performance.now()` delta |
| Draw calls per frame | ≤ 30 | Count `ctx.drawImage()` calls |
| JS bundle size | < 50 KB minified | `vite build` output |
| Total asset size | < 500 KB | `du -sh dist/` |
| Individual sprite sheet | ≤ 512 × 512 px | Check file dimensions |
| Procedural audio buffers | Generated at init | No external audio files |
| Heap memory | < 50 MB | Chrome DevTools Memory tab |
| First paint | < 2 s on 3G | Chrome Lighthouse |
| Time to interactive | < 3 s on 3G | Chrome Lighthouse |

### Mobile Input Normalisation

Use **Pointer Events** (unified mouse + touch API):

```js
class Input {
  #listeners = [];

  init(canvas) {
    const normalize = (e) => {
      e.preventDefault(); // prevent scroll/zoom on touch

      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;

      return {
        type: e.type,
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
        pointerId: e.pointerId,
      };
    };

    canvas.addEventListener('pointerdown', (e) => this.#emit(normalize(e)));
    canvas.addEventListener('pointerup', (e) => this.#emit(normalize(e)));

    // Prevent context menu on long press
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Prevent double-tap zoom
    canvas.style.touchAction = 'none';
  }

  onInput(cb) { this.#listeners.push(cb); }
  #emit(ev) { this.#listeners.forEach(cb => cb(ev)); }
}
```

**Critical CSS for mobile input:**

```css
canvas {
  touch-action: none;         /* prevent browser gestures */
  -webkit-tap-highlight-color: transparent;  /* no tap flash */
  user-select: none;          /* prevent text selection */
}
```

### Viewport & Orientation

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
```

- Game is designed for **portrait** orientation (2:3 ratio).
- In **landscape**, the game still works but is pillarboxed with larger margins.
- No orientation lock is forced (don't restrict the player).
- Canvas resizes on `window.resize` and `orientationchange` events.

```js
function handleResize() {
  resizeCanvas(canvas);                    // from ui-ux.md
  game.sceneManager.current?.onResize?.(); // optional scene hook
}

window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => {
  // Delay to allow browser to finish rotation
  setTimeout(handleResize, 100);
});
```

### Canvas Rendering Optimisations

#### 1. Integer Coordinates

```js
// GOOD — crisp pixel art
ctx.drawImage(sprite, Math.round(x), Math.round(y), w, h);

// BAD — blurry subpixel rendering
ctx.drawImage(sprite, x, y, w, h);
```

#### 2. Disable Image Smoothing

```js
ctx.imageSmoothingEnabled = false;
// Also in CSS: image-rendering: pixelated
```

#### 3. Offscreen Canvas for Static Backgrounds

```js
// Pre-render the ocean background once
const bgCanvas = document.createElement('canvas');
bgCanvas.width = 480;
bgCanvas.height = 720;
const bgCtx = bgCanvas.getContext('2d');
drawOceanBackground(bgCtx); // tiles, gradient, etc.

// In render loop — single draw call for entire background
ctx.drawImage(bgCanvas, 0, 0);
```

#### 4. Avoid save/restore in Hot Path

```js
// SLOW — save/restore is expensive
ctx.save();
ctx.translate(x, y);
ctx.rotate(angle);
ctx.drawImage(sprite, -w/2, -h/2, w, h);
ctx.restore();

// FASTER — manual transform reset
ctx.setTransform(1, 0, 0, 1, x, y);
ctx.rotate(angle);
ctx.drawImage(sprite, -w/2, -h/2, w, h);
ctx.setTransform(1, 0, 0, 1, 0, 0); // reset
```

#### 5. Object Pooling for Particles

```js
class ParticlePool {
  #pool = [];
  #active = [];

  get(x, y, vx, vy, life) {
    const p = this.#pool.pop() || {};
    Object.assign(p, { x, y, vx, vy, life, alive: true });
    this.#active.push(p);
    return p;
  }

  update(dt) {
    for (let i = this.#active.length - 1; i >= 0; i--) {
      const p = this.#active[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        this.#pool.push(this.#active.splice(i, 1)[0]);
      } else {
        p.x += p.vx * dt * 0.001;
        p.y += p.vy * dt * 0.001;
        p.vy += 200 * dt * 0.001; // gravity
      }
    }
  }

  render(ctx) {
    for (const p of this.#active) {
      ctx.fillStyle = `rgba(139, 90, 43, ${p.life / 500})`; // wood colour, fading
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 3);
    }
  }
}
```

### Memory Management

- **No per-frame allocations** — Pre-allocate arrays and objects. Reuse them.
- **Pool particles** — Don't create/destroy objects; recycle them (see above).
- **Limit cached images** — Asset cache should hold only the manifest entries. Don't cache dynamically generated canvases beyond what's needed.
- **Clear references on scene exit** — When a scene exits, null out entity arrays and effect lists.

### Battery Considerations

- **Pause when hidden** — When the tab is not visible, stop the game loop.

```js
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    game.stop();
  } else {
    game.start(); // restarts the loop, reset accumulator
  }
});
```

- **No wake locks** — Don't prevent the screen from sleeping.
- **Minimal audio when inactive** — If the game is paused, suspend the AudioContext.

### Testing on Constrained Devices

- **Chrome DevTools → Performance → CPU throttling**: Test at 4× slowdown.
- **Chrome DevTools → Network → Throttle**: Test on "Slow 3G".
- **Device mode**: Test at common mobile resolutions (375×667, 390×844, 360×800).
- **Real device**: Test on at least one real Android phone (mid-range, ~2 years old).

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Target frame rate | 60 fps | Standard for smooth gameplay |
| Min acceptable frame rate | 30 fps | Below this, gameplay feels sluggish |
| Rendering | Canvas 2D (not WebGL) | Simpler, sufficient for 2D pixel art, broader compatibility |
| Input API | Pointer Events | Unified mouse + touch; no separate touch handlers |
| touch-action CSS | `none` on canvas | Prevents browser gestures from interfering |
| Orientation | Portrait preferred, both supported | Don't restrict; handle both gracefully |
| Pause on hidden tab | Yes | Saves battery, prevents accumulator overflow |
| Object pooling | Yes for particles | Prevents GC pauses during gameplay |
| Offscreen canvas | Yes for static backgrounds | Reduces per-frame draw calls |

---

## Pitfalls

1. **No `touch-action: none`** — Without this CSS, touch events trigger scroll, zoom, and browser gestures. The game becomes unplayable on mobile.
2. **Float coordinates** — Drawing sprites at fractional pixel positions causes blur. Always `Math.round()` coordinates.
3. **No visibility change handler** — When the user switches tabs, `requestAnimationFrame` stops but the clock keeps ticking. Returning after 30 seconds causes a massive accumulator spike (spiral of death). Pause the loop on `visibilitychange`.
4. **Testing only on desktop** — Performance that's fine on a desktop can be terrible on a mobile phone. Always test on CPU-throttled Chrome and a real device.
5. **Creating objects in the render loop** — Even small object literals `{}` trigger GC if done 60 times/second. Pre-allocate and reuse.
6. **Large sprite sheets** — A 1024×1024 PNG can cause frame drops when first decoded on mobile GPUs. Keep sheets ≤ 512×512.
7. **Not preventing double-tap zoom** — Without `touch-action: none` and `user-scalable=no`, double-tap zooms the page. This breaks the game layout.
8. **orientationchange without delay** — Some browsers report the old dimensions during `orientationchange`. Add a 100 ms `setTimeout` before recalculating.

---

## Checklists

### Mobile Setup
- [ ] Viewport meta tag includes `user-scalable=no, maximum-scale=1.0`
- [ ] Canvas has `touch-action: none` CSS
- [ ] Canvas has `-webkit-tap-highlight-color: transparent`
- [ ] Canvas has `user-select: none`
- [ ] Pointer events used (not touch events)
- [ ] Context menu prevented on canvas
- [ ] Canvas resizes on `resize` and `orientationchange`
- [ ] `orientationchange` handler has 100 ms delay

### Performance Verification
- [ ] Steady 60 fps on desktop (Chrome DevTools Performance)
- [ ] Above 30 fps on mobile (or CPU-throttled 4×)
- [ ] Draw calls ≤ 30 per frame
- [ ] JS bundle < 50 KB minified (check `vite build` output)
- [ ] Total assets < 500 KB
- [ ] Heap memory < 50 MB during gameplay
- [ ] No GC pauses visible in Performance timeline

### Battery & Lifecycle
- [ ] Game loop stops on `visibilitychange` (hidden)
- [ ] Game loop resumes on `visibilitychange` (visible)
- [ ] Accumulator reset when resuming (no catch-up frames)
- [ ] AudioContext suspended when tab is hidden
- [ ] AudioContext resumed when tab is visible

### Rendering Quality
- [ ] All sprites drawn at integer coordinates
- [ ] `ctx.imageSmoothingEnabled = false`
- [ ] `image-rendering: pixelated` set on canvas CSS
- [ ] Static background uses offscreen canvas
- [ ] Particles pooled and recycled

---

## Mini Examples

### Full resize handler

```js
function resizeCanvas(canvas) {
  const targetW = 480;
  const targetH = 720;
  const ratio = targetW / targetH;

  let w = window.innerWidth;
  let h = window.innerHeight;

  if (w / h > ratio) {
    w = Math.floor(h * ratio);
  } else {
    h = Math.floor(w / ratio);
  }

  // Integer scale for crisp pixels
  const scale = Math.max(1, Math.floor(w / targetW));
  canvas.style.width = `${targetW * scale}px`;
  canvas.style.height = `${targetH * scale}px`;
  canvas.width = targetW;
  canvas.height = targetH;
}
```

### Visibility change lifecycle

```js
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    game.stop();
    game.audio.context.suspend();
  } else {
    game.audio.context.resume();
    game.start();
  }
});
```
