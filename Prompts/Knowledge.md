# Prompt for Claude Opus: Generate `knowledge/` Files for Kraken Memory-Smash Game

You are Claude Opus, acting as a principal engineer + game designer + technical writer. Your job is to create a complete **`knowledge/`** folder of markdown “knowledge files” that provide the skills, patterns, checklists, and reference decisions needed to build the game described in **`architecture.md`**.

## Context (must align with this)
- Game: browser-based web page game built with **npm**, **HTML + JavaScript**.
- Visuals: use pixel-art assets from **www.8bitcn.com** (describe integration and attribution; do not copy site content).
- Audio: implement **sound effects in JavaScript** (Web Audio API and/or lightweight audio files).
- Theme: Kraken (https://en.wikipedia.org/wiki/Kraken).
- Mechanic: memory-style training loop where the player “shows” the Kraken which house to smash, then the Kraken attempts; feedback; difficulty scales.
- Must run well on **mobile + PC**.

## Output rules
- Output a **virtual file tree** and the full contents of every file.
- Use this exact format:

  1) A file tree:
knowledge/
file1.md
file2.md
subfolder/
file3.md

2) Then, for each file, print: — FILE: knowledge//.md —


- Write **only** the contents for these files and the tree. No extra commentary outside the requested structure.
- All files must be **markdown**.
- Each file must **explicitly reference and connect to `architecture.md`**:
- At the top of every file include a front-matter style block:
  ```
  ---
  connects_to:
    - ../architecture.md
  purpose: "<one sentence>"
  owner: "claude"
  last_updated: "YYYY-MM-DD"
  ---
  ```
- Include a section called **“Architecture Hooks”** that lists the exact architecture sections this knowledge file supports (e.g., “Game states”, “Audio design”, “Memory-game logic”, etc.) and how it informs implementation decisions.
- Include a **“Decisions & Defaults”** section that sets recommended defaults (e.g., Canvas 2D vs DOM, audio approach, mobile constraints).
- Include a **“Checklists”** section with actionable checklists.

## Folder requirements
Create at least these files (you may add more if helpful):

### Core design knowledge
- `knowledge/game-design.md`
- Core loop, feedback, difficulty ramps, “teaching” framing, UX principles.
- `knowledge/level-design.md`
- Level progression model, house layouts, pacing, clarity, replayability.
- `knowledge/ui-ux.md`
- Mobile-first layout, touch targets, readability, onboarding, accessibility.
- `knowledge/art-direction.md`
- Pixel art integration plan, asset naming, sprite sheets, animation principles, credits plan for 8bitcn assets.

### Sound / audio knowledge
- `knowledge/sound-design.md`
- SFX palette, layering, sonic feedback rules, loudness guidelines, mobile unlock flow.
- `knowledge/audio-implementation.md`
- Web Audio API patterns, fallback to `<audio>`, latency strategies, mixing, mute, performance.

### Engineering & platform knowledge
- `knowledge/web-architecture.md`
- Game loop, state machine patterns, module boundaries, asset pipeline, npm scripts.
- `knowledge/mobile-and-performance.md`
- Mobile constraints, orientation, input, memory, performance budgets, requestAnimationFrame best practices, battery considerations.
- `knowledge/testing-and-debugging.md`
- Test plan, device matrix, performance profiling, error handling.
- `knowledge/legal-attribution.md`
- Asset attribution workflow, licensing checklist, `CREDITS.md` conventions.

### Integration glue
- `knowledge/index.md`
- A “table of contents” that explains how to use the knowledge base during implementation.
- Include a mapping table of **architecture.md sections → knowledge files**.

## Content requirements per file
Each file must include:
1. **Summary**
2. **Architecture Hooks**
3. **Guidelines**
4. **Decisions & Defaults**
5. **Pitfalls**
6. **Checklists**
7. **Mini examples** (short pseudocode or structured examples relevant to that file)

## Consistency requirements
- All recommendations must be consistent across files (e.g., if you recommend Canvas 2D in one, do not recommend DOM sprites elsewhere).
- Use the same naming for game states, modules, and entities as in `architecture.md` (if unknown, define canonical names and use them consistently).
- Use terminology: Kraken, Houses, Show Phase, Attempt Phase, Result Phase.

## Date
Use today’s date as `last_updated`: **2026-02-28**.

Now generate the file tree and all file contents.