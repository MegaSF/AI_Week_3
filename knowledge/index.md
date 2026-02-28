---
connects_to:
  - ../plans/architecture.md
purpose: "Table of contents and usage guide for the knowledge base, mapping architecture sections to knowledge files"
owner: "claude"
last_updated: "2026-02-28"
---

# Knowledge Base — Index

## Summary

This file is the entry point for the Kraken Memory-Smash knowledge base. It explains what each knowledge file contains, how to use the knowledge base during implementation, and provides a direct mapping from every section of `architecture.md` to the knowledge file(s) that support it.

**How to use this knowledge base:**

1. Open `architecture.md` to understand *what* the game is.
2. Before implementing a section, consult the corresponding knowledge file(s) below to understand *how* and *why*.
3. Follow the checklists in each knowledge file to verify your work.
4. When in doubt, the Decisions & Defaults in each file represent the canonical choice — do not deviate without updating all affected files.

---

## Architecture Hooks

This index connects to **all 14 sections** of `architecture.md` and serves as the routing layer for the entire knowledge base.

---

## Architecture → Knowledge File Mapping

| # | Architecture Section | Primary Knowledge File | Supporting Files |
|---|----------------------|------------------------|------------------|
| 1 | Project Goals & Non-Goals | [game-design.md](game-design.md) | [web-architecture.md](web-architecture.md) |
| 2 | User Experience | [game-design.md](game-design.md) | [ui-ux.md](ui-ux.md), [level-design.md](level-design.md) |
| 3 | Tech Stack & Tooling | [web-architecture.md](web-architecture.md) | [mobile-and-performance.md](mobile-and-performance.md) |
| 4 | Rendering Approach | [art-direction.md](art-direction.md) | [web-architecture.md](web-architecture.md), [mobile-and-performance.md](mobile-and-performance.md) |
| 5 | Game Architecture | [web-architecture.md](web-architecture.md) | [game-design.md](game-design.md) |
| 6 | Entities & Components | [game-design.md](game-design.md) | [art-direction.md](art-direction.md), [web-architecture.md](web-architecture.md) |
| 7 | Memory-Game Logic | [level-design.md](level-design.md) | [game-design.md](game-design.md) |
| 8 | Input Handling | [ui-ux.md](ui-ux.md) | [mobile-and-performance.md](mobile-and-performance.md) |
| 9 | Audio Design | [sound-design.md](sound-design.md) | [sound-design-implementation.md](sound-design-implementation.md), [music-design.md](music-design.md) |
| 10 | Data & Persistence | [web-architecture.md](web-architecture.md) | [ui-ux.md](ui-ux.md) |
| 11 | Performance Considerations | [mobile-and-performance.md](mobile-and-performance.md) | [web-architecture.md](web-architecture.md), [art-direction.md](art-direction.md) |
| 12 | Testing & Debugging | [testing-and-debugging.md](testing-and-debugging.md) | [mobile-and-performance.md](mobile-and-performance.md) |
| 13 | Milestones | [game-design.md](game-design.md) | [testing-and-debugging.md](testing-and-debugging.md) |
| 14 | Legal / Attribution | [legal-attribution.md](legal-attribution.md) | [art-direction.md](art-direction.md) |

---

## Knowledge File Inventory

| File | Category | One-Line Purpose |
|------|----------|------------------|
| [game-design.md](game-design.md) | Core Design | Core loop, feedback, difficulty ramps, teaching framing, UX principles |
| [level-design.md](level-design.md) | Core Design | Level progression, house layouts, pacing, clarity, replayability |
| [ui-ux.md](ui-ux.md) | Core Design | Mobile-first layout, touch targets, readability, onboarding, accessibility |
| [art-direction.md](art-direction.md) | Core Design | Pixel art integration, asset naming, sprite sheets, animation, 8bitcn credits |
| [sound-design.md](sound-design.md) | Audio | SFX palette, layering, sonic feedback rules, loudness, mobile unlock |
| [sound-design-implementation.md](sound-design-implementation.md) | Audio | Web Audio API SFX implementation, procedural synthesis, timing, mixing, performance |
| [music-design.md](music-design.md) | Audio | Procedural melody composition, multi-song support, dynamic music switching, drum synthesis |
| [web-architecture.md](web-architecture.md) | Engineering | Game loop, state machine, module boundaries, asset pipeline, npm scripts |
| [mobile-and-performance.md](mobile-and-performance.md) | Engineering | Mobile constraints, orientation, input, memory, performance budgets |
| [testing-and-debugging.md](testing-and-debugging.md) | Engineering | Test plan, device matrix, performance profiling, error handling |
| [legal-attribution.md](legal-attribution.md) | Legal | Asset attribution workflow, licensing checklist, CREDITS.md conventions |

---

## Guidelines

### Using This Knowledge Base During Development

1. **Before starting a milestone** — Re-read the relevant knowledge files and tick off the "ready to start" items in each checklist.
2. **During implementation** — Use Guidelines sections as coding standards; use Decisions & Defaults as tie-breakers.
3. **Before a PR / code review** — Run through every Checklist in the affected knowledge files.
4. **When debugging** — Consult the Pitfalls sections to check for known gotchas.

### Keeping Files in Sync

- If you change a Decision or Default, search all knowledge files for the same topic and update them.
- The `last_updated` field in each file's front-matter must be bumped when the file is modified.
- If a new architecture section is added, update this mapping table.

---

## Decisions & Defaults

| Decision | Default | Files That Depend On It |
|----------|---------|------------------------|
| Rendering engine | Canvas 2D | art-direction, web-architecture, mobile-and-performance |
| Audio engine | Web Audio API (no Howler.js) | sound-design, sound-design-implementation, music-design |
| Audio assets | 100% procedural — no .wav files | sound-design, audio-implementation, music-design |
| Bundler | Vite | web-architecture, testing-and-debugging |
| Test runner | Vitest | testing-and-debugging, web-architecture |
| Runtime dependencies | Zero (pure browser APIs) | web-architecture, mobile-and-performance |
| Persistence | localStorage only | web-architecture, ui-ux |
| Asset source | 8bitcn.com pixel art | art-direction, legal-attribution |
| Game terminology | Kraken, House, Effect, Show Phase, Attempt Phase, Result Phase | All files |

---

## Checklists

### Before First Implementation Session
- [ ] Read `architecture.md` end to end
- [ ] Read this `index.md` and understand the mapping
- [ ] Skim every knowledge file's Summary and Decisions & Defaults
- [ ] Set up project scaffold (see web-architecture.md checklist)

### Before Each Milestone
- [ ] Identify which architecture sections the milestone touches
- [ ] Read the corresponding knowledge files in full
- [ ] Print/open the relevant checklists for reference during coding

### Before Shipping
- [ ] All checklists in all knowledge files are complete
- [ ] `CREDITS.md` is up to date (see legal-attribution.md)
- [ ] Cross-browser and mobile testing done (see testing-and-debugging.md)

---

## Pitfalls

- **Skipping the knowledge base** — Jumping straight to code without reading the relevant knowledge file leads to inconsistent decisions (e.g., accidentally using DOM sprites when Canvas 2D is the canonical choice).
- **Stale files** — If you update architecture.md but not the knowledge base, decisions drift and contradict each other.
- **Over-reliance on one file** — Most features span 2–3 knowledge files. Always check the "Supporting Files" column in the mapping table.

---

## Mini Examples

### Looking up guidance for a feature

> "I need to implement the Show Phase highlight animation."

1. Check mapping: §7 Memory-Game Logic → `level-design.md` (primary), `game-design.md` (supporting).
2. Open `level-design.md` → Show Phase section for pacing & timing rules.
3. Open `game-design.md` → Feedback section for animation feel guidelines.
4. Open `art-direction.md` → Highlight/animation guidelines for pixel art constraints.

### Resolving a decision conflict

> "Should I use `<audio>` elements or Web Audio API for the smash sound?"

1. Check `index.md` Decisions & Defaults table → **Web Audio API**.
2. Read `audio-implementation.md` → Procedural generation patterns for all SFX.
3. Answer: Web Audio API procedural generation for all sounds. No `.wav` files, no `<audio>` elements. Complex textured sounds (splash, wood crack) use pre-generated `AudioBuffer` objects.
