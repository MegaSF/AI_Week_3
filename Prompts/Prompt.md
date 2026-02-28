# Prompt for Claude: Generate `architecture.md` for Kraken Memory-Smash Game

You are Claude, acting as a senior game engineer + technical writer. Produce a single file named **`architecture.md`** (markdown) that describes the full technical architecture for a small browser game.

## Game summary
- Platform: web browser game built with **npm**, **HTML + JavaScript** (no TypeScript required).
- Visuals: use assets from **www.8bitcn.com** (pixel art style). Explain how assets are organized, loaded, and referenced. (Do not embed or copy the site’s content; just describe integration and attribution needs.)
- Audio: implement **sound effects in JavaScript** (Web Audio API or lightweight JS audio approach). Include how sounds are generated/played, and how to keep latency low.
- Theme: a **Kraken** (https://en.wikipedia.org/wiki/Kraken).
- Core mechanic: a **memory-style training game** where the player *shows* the Kraken which **house** to smash, then the Kraken tries to smash the correct one.
  - “Show phase”: indicate the target house clearly.
  - “Attempt phase”: Kraken chooses a house to smash.
  - Correct choice: satisfying smash animation/sfx, score/progress.
  - Wrong choice: feedback, repeat/adjust difficulty.
- Educational intent: teach the “Kraken” (as a character/creature) through repetition and pattern recognition. The player is effectively training it.

## Output requirements
Write **only** the contents of `architecture.md` in markdown. No extra commentary.

`architecture.md` must include:

1. **Project goals & non-goals**
   - Small scope, fun, accessible, runs in modern browsers.
   - Define what “done” means.

2. **User experience**
   - Core loop in steps.
   - Game states (menu, level intro, show, attempt, result, next level).
   - Difficulty progression (e.g., number of houses, speed, distractions, sequence length).

3. **Tech stack & tooling**
   - npm-based workflow (dev server, build, lint/format).
   - Suggested minimal dependencies (if any) and why.
   - Folder structure (src/, assets/, audio/, etc.).

4. **Rendering approach**
   - Choose either Canvas 2D or DOM-based sprites; justify choice.
   - How sprites/tiles from 8bitcn-like assets are used.
   - Asset loading strategy, caching, and fallback if an asset fails.

5. **Game architecture**
   - Core modules/classes (Game, SceneManager/StateMachine, Renderer, Input, Audio, Assets, Entities).
   - Event flow and update loop (fixed timestep vs variable).
   - How state is stored and reset between rounds.

6. **Entities & components**
   - Kraken entity (idle, aiming, smashing, recovering).
   - House entities (id, position, “damage” states, smashed state).
   - Effects (particles, screen shake).

7. **Memory-game logic**
   - Data model for “target house” (or sequence if you propose sequence-based levels).
   - Algorithm for selecting targets and increasing difficulty.
   - How “showing” works (highlight, pointer, animation).
   - How the Kraken “chooses” (player-triggered, AI/random with improving accuracy, or deterministic based on prior rounds) — pick one and explain.

8. **Input handling**
   - Mouse + touch support.
   - Accessibility notes (keyboard support optional but recommended).

9. **Audio design (JS sound effects)**
   - Approach: Web Audio API oscillators/noise buffers and/or small wav files.
   - SFX list: splash, tentacle slam, wood crack, success chime, error buzzer.
   - Volume controls, mute, mobile autoplay restrictions and how to unlock audio.

10. **Data & persistence**
   - Score/progress tracking.
   - LocalStorage for best score / unlocked levels (optional).
   - No backend required.

11. **Performance considerations**
   - Asset sizes, draw calls, simple animations.
   - Mobile constraints.

12. **Testing & debugging**
   - Basic manual test checklist.
   - Optional lightweight unit tests for logic modules.

13. **Milestones**
   - Build plan in small steps (MVP → polish).
   - Include time-boxed “nice-to-haves” list.

14. **Legal/attribution notes**
   - Mention that external assets require respecting licensing/attribution.
   - Explain how to document asset sources in a `CREDITS.md`.

## Tone & formatting
- Be concise but complete—aim for a practical architecture doc someone can implement.
- Use headings, bullet lists, and (where helpful) small pseudocode blocks.
- Assume the reader is comfortable with JS and npm.

Begin writing `architecture.md` now.