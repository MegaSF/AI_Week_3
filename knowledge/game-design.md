---
connects_to:
  - ../plans/architecture.md
purpose: "Define the core game loop, feedback systems, difficulty ramps, teaching framing, and UX principles for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Game Design Knowledge

## Summary

Kraken Memory-Smash is a browser-based memory training game where the player watches a sequence of highlighted houses, then directs a Kraken to smash them in the same order. The core design philosophy is **"teach, test, reward"** — each round teaches the player a sequence, tests their recall, and rewards correct answers with satisfying destruction animations and sound effects.

This file defines the design pillars, core loop mechanics, feedback language, difficulty scaling philosophy, and the "teaching framing" that makes the game feel like the player is *training* a Kraken rather than simply memorising a list.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §1 Project Goals & Non-Goals | Translates project goals into design pillars and design non-goals |
| §2 User Experience | Expands the core loop and state diagram into design intent and feel |
| §5 Game Architecture | Informs scene transitions and state flow from a design perspective |
| §6 Entities & Components | Defines the *behaviour* and *personality* of entities (Kraken, House) |
| §7 Memory-Game Logic | Provides the design reasoning behind sequence generation, mistake limits, scoring |
| §13 Milestones | Maps design features to milestone deliverables |

---

## Guidelines

### Design Pillars

1. **Simple to learn, hard to master** — The first level has 3 houses and a sequence of 1. A child should be able to complete it in seconds. By level 6, experienced players are challenged.
2. **Satisfying destruction** — Every correct answer must *feel* impactful: screen shake, particle burst, wood-crack SFX, and the Kraken's triumphant animation.
3. **Clear feedback, always** — The player must never be confused about what happened. Correct = green flash + chime. Wrong = red flash + buzzer + the correct house is revealed.
4. **Forgiving but fair** — Players get 2 mistakes per round before failing. This prevents frustration while maintaining stakes.
5. **Teaching framing** — The narrative is "you are showing the Kraken which houses to smash." This frames memorisation as *teaching*, which is more engaging than abstract recall.

### Core Loop (Detailed)

```
┌─────────────────────────────────────────────────────────┐
│  MENU                                                    │
│  "Start" → creates Round(level=1)                        │
└────────────────────────┬────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────┐
│  LEVEL INTRO                                             │
│  "Level N — Show the Kraken N houses!" (1.5s overlay)    │
└────────────────────────┬────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────┐
│  SHOW PHASE                                              │
│  Sequence plays: houses highlight one by one.            │
│  Player watches and memorises.                           │
│  Duration: sequenceLength × (showTimeMs + 300ms gap)     │
└────────────────────────┬────────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────────┐
│  ATTEMPT PHASE                                           │
│  Player clicks houses in remembered order.               │
│  Kraken smashes each one.                                │
│  Per-click: correct → score + FX, wrong → error + reveal │
│  End: all correct OR mistakes ≥ 2                        │
└──────────┬─────────────────────────────┬────────────────┘
           ▼                             ▼
    All correct                    Mistakes ≥ 2
           │                             │
           ▼                             ▼
┌──────────────────┐          ┌───────────────────┐
│  LEVEL COMPLETE  │          │    RESULT (Fail)  │
│  Score summary   │          │  "Try Again" btn  │
│  "Next Level"    │          │  Retry same level │
└────────┬─────────┘          └────────┬──────────┘
         ▼                             ▼
   Next level                   Same level again
   (or GameOver if                (or GameOver if
    level > max)                   lives = 0)
```

### Teaching Framing

The UI language must reinforce that the player is *teaching* the Kraken:

| Phase | UI Text | Tone |
|-------|---------|------|
| Show | "Watch carefully! Show the Kraken where to smash." | Instructive |
| Attempt | "Now tap the houses in order!" | Encouraging |
| Correct | "The Kraken remembered!" | Celebratory |
| Wrong | "Oops! The Kraken got confused." | Gentle, forgiving |
| Level Complete | "The Kraken learned well! Level N complete." | Rewarding |
| Game Over | "The Kraken is tired. Your score: X" | Playful, not punishing |

### Feedback Language

Every player action must produce immediate, multi-channel feedback:

| Event | Visual | Audio | Haptic (if supported) |
|-------|--------|-------|-----------------------|
| House highlighted (Show Phase) | Yellow pulse + pointer arrow | Soft "pip" | None |
| Correct smash | Green flash, particles, screen shake | Wood-crack + success chime | Short vibration |
| Wrong smash | Red flash on chosen, green flash on correct | Error buzzer | Long vibration |
| Level complete | Score tally animation | Fanfare (rising chime sequence) | None |
| Game over | Kraken waves goodbye | Splash sound | None |

### Scoring

```
base       = level × 100
penalty    = mistakes × 50
streakBonus = consecutiveCorrect × 25
roundScore = max(0, base − penalty + streakBonus)
```

- Score is always ≥ 0 (never negative).
- Higher levels have a higher base score, rewarding progression.
- Mistakes deduct points (−50 each) but the score floor is 0.
- Streaks (consecutive correct answers) add a bonus (+25 each).
- Best score is persisted to `localStorage` as `kraken_bestScore`.

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Mistakes before fail | 2 | Enough to be forgiving; enough to feel consequential |
| Show time per target (level 1) | 1500 ms | Comfortable for first-time players; tested heuristic |
| Minimum show time (high levels) | 800 ms | Below this, recall becomes reflexive rather than memory-based |
| Gap between targets in show | 300 ms | Enough to see the transition; not so long it's boring |
| Level intro duration | 1500 ms | Long enough to read; short enough to not feel slow |
| Maximum sequence length | 5 | Beyond 5, average players can't succeed; keep it fun |
| Maximum house count | 6 | Canvas gets crowded beyond 6; diminishing returns on difficulty |
| Retry on fail | Same level | Prevents progress loss; keeps player in flow |
| Game Over trigger | Fail same level 3 times | Prevents infinite frustration loop |

---

## Pitfalls

1. **Sequence too long too fast** — If sequence length ramps faster than show time decreases, difficulty spikes unnaturally. Always increase only one variable per level.
2. **Unclear highlight** — If the Show Phase highlight isn't visually distinct enough, players will blame the game, not their memory. Use high-contrast pulse + directional indicator (arrow).
3. **No reveal on wrong answer** — If the player gets it wrong and doesn't see which house was correct, they can't learn. Always reveal the correct house.
4. **Punishing scoring** — Subtracting points for mistakes makes casual players feel bad. Use streak-break instead of point loss.
5. **Dead time** — Long pauses between phases feel buggy. Keep transitions under 500 ms. If loading is needed, show a micro-animation.
6. **No teaching text** — Without framing text ("Show the Kraken…"), the game feels like a dry memory test. The narrative wrapper is essential for engagement.
7. **Inconsistent entity personality** — The Kraken should feel like a lovable, slightly clumsy creature. If animations or text make it feel menacing, the tone is wrong.

---

## Checklists

### Core Loop Verification
- [ ] Menu → LevelIntro transition works
- [ ] LevelIntro displays correct level number and house count
- [ ] Show Phase highlights houses in exact sequence order
- [ ] Show Phase timing matches `getDifficultyConfig(level).showTimeMs`
- [ ] Attempt Phase accepts clicks and triggers Kraken animation
- [ ] Correct click → score incremented, streak incremented, success FX
- [ ] Wrong click → mistake counted, correct house revealed, error FX
- [ ] 2 mistakes → round fails → Result scene
- [ ] All correct → LevelComplete scene
- [ ] LevelComplete → next level starts with new round object
- [ ] GameOver shows final score and best score

### Feedback Verification
- [ ] Every house click produces visual AND audio feedback within 100 ms
- [ ] Correct/wrong states are visually distinguishable (green vs red)
- [ ] Screen shake occurs on correct smash
- [ ] Particles emit from smashed house
- [ ] No feedback channel is missing (visual, audio, text)

### Scoring Verification
- [ ] Score is never negative
- [ ] Streak bonus applies correctly for consecutive correct answers
- [ ] Level multiplier scales with level number
- [ ] Best score updates in `localStorage` when current score exceeds it
- [ ] Best score displays correctly on Menu and GameOver screens

---

## Mini Examples

### Teaching framing in code

```js
// In LevelIntroScene.js
enter(data) {
  const { level, houseCount } = data;
  this.text = `Level ${level} — Show the Kraken ${houseCount} houses!`;
  this.timer = 1500; // ms
}

update(dt) {
  this.timer -= dt;
  if (this.timer <= 0) {
    this.sceneManager.replace('show', this.data);
  }
}
```

### Feedback dispatch pattern

```js
// In AttemptScene.js — after player clicks a house
if (clickedHouseId === round.sequence[round.currentIndex]) {
  // CORRECT
  round.currentIndex++;
  round.consecutiveCorrect++;
  round.score += calcScore(round);
  this.audio.play('success_chime');
  this.audio.play('wood_crack');
  this.effects.push(Effect.particles(house.position));
  this.effects.push(Effect.screenShake(6, 200));
  house.damage = Math.min(house.damage + 1, 2);
} else {
  // WRONG
  round.mistakes++;
  round.consecutiveCorrect = 0;
  this.audio.play('error_buzzer');
  this.effects.push(Effect.flash(house, 'red', 300));
  this.effects.push(Effect.flash(correctHouse, 'green', 500)); // reveal
  if (round.mistakes >= 2) {
    this.sceneManager.replace('result', { ...round, passed: false });
  }
}
```

### Scoring calculation

```js
export function calcScore(round) {
  const base = 100;
  const streak = round.consecutiveCorrect * 25;
  const multiplier = 1 + (round.level - 1) * 0.5;
  return Math.round((base + streak) * multiplier);
}
```
