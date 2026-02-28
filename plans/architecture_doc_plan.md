# Plan: Write `architecture.md`

> This plan describes **what** goes into the architecture document, section by section, so the writing phase is fast and complete.

---

## 1. Document Outline (maps to Prompt §1–§14)

| # | Section | Key content to include | Est. length |
|---|---------|------------------------|-------------|
| 1 | Project Goals & Non-Goals | Scope: small browser game, fun, accessible, modern browsers. Define "done" = playable loop with 5+ levels, score, SFX, mobile-friendly. Non-goals: multiplayer, backend, monetisation. | 8–12 bullets |
| 2 | User Experience | Core loop (menu → show → attempt → result → next level). State diagram. Difficulty curve: houses 3→6, speed ↑, sequence length ↑, distractors. | Diagram + bullets |
| 3 | Tech Stack & Tooling | npm, Vite (dev server + build), ESLint + Prettier. Zero runtime deps preferred (maybe Howler.js for audio). Folder tree: `src/`, `assets/`, `audio/`, `public/`. | Folder tree + table |
| 4 | Rendering Approach | **Canvas 2D** chosen (simpler animation pipeline, pixel-perfect scaling). Sprite-sheet slicing. Asset loader with Promise.all, cache Map, fallback colour-rect. | Pseudocode snippet |
| 5 | Game Architecture | Modules: `Game`, `SceneManager`, `Renderer`, `Input`, `Audio`, `AssetLoader`, entity classes. Fixed-timestep loop (16.67 ms tick, interpolated render). State reset via `Round` value-object. | Class diagram (text) |
| 6 | Entities & Components | `Kraken` (states: idle / aiming / smashing / recovering). `House` (id, pos, damageLevel 0-2, smashed bool). `Effect` (particles, screen-shake). | State table |
| 7 | Memory-Game Logic | Target model: array of house IDs (sequence length = difficulty). Selection algo: weighted random, no immediate repeats. Show phase: pulsing highlight + pointer arrow, 1.5 s per target. Kraken choice: **player-triggered** (player clicks house, Kraken smashes it). | Algorithm pseudocode |
| 8 | Input Handling | Pointer events (mouse + touch unified). Optional keyboard (arrow keys + Enter). Focus ring for a11y. | Bullet list |
| 9 | Audio Design | Web Audio API primary; Howler.js fallback. SFX: splash, tentacle-slam, wood-crack, success-chime, error-buzzer. Generated via oscillator + noise buffer OR tiny .wav (<20 KB each). Mute toggle, volume slider. Mobile unlock on first interaction. | SFX table + code hint |
| 10 | Data & Persistence | `localStorage` keys: `kraken_bestScore`, `kraken_unlockedLevel`. JSON serialisation. No backend. | Schema snippet |
| 11 | Performance | Target 60 fps. Sprite sheets < 512×512 per sheet. Offscreen canvas for pre-compositing. Limit draw calls to ≤ 30/frame. Lazy-load non-critical assets. | Checklist |
| 12 | Testing & Debugging | Manual checklist (10 items). Optional: Vitest unit tests for logic modules (`sequence.test.js`, `scoring.test.js`). | Checklist + test list |
| 13 | Milestones | MVP (3 milestones), Polish (2 milestones), Nice-to-haves (time-boxed). | Gantt-style table |
| 14 | Legal / Attribution | 8bitcn.com licence check. `CREDITS.md` template. Font/audio attribution. | Template block |

---

## 2. Writing Process

1. **Skeleton pass** — create all headings and placeholder bullets.
2. **Content pass** — fill every section following the table above.
3. **Pseudocode pass** — add code snippets for §4, §5, §7, §9, §10.
4. **Review pass** — verify every Prompt requirement is covered (14 / 14).
5. **Format pass** — consistent heading levels, no orphan sections.

## 3. Acceptance Criteria

- [ ] All 14 sections present with substantive content.
- [ ] At least 3 pseudocode/code-hint blocks.
- [ ] Folder-structure tree included.
- [ ] State diagram or table for game states.
- [ ] SFX table with filenames / generation approach.
- [ ] Milestones table with MVP → polish breakdown.
- [ ] `CREDITS.md` template included.
- [ ] Tone is concise, practical, implementable.
