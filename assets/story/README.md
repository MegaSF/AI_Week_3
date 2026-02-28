# Story — Kraken Memory-Smash

> This folder contains the narrative content for the game's cinematic sequences.
> Each markdown file represents one story chapter, tied to a character and game milestone.

## Format

Each story file uses a structured front-matter block that the `CinematicEngine` parses at runtime:

```yaml
---
id: unique-slug
character: Character Name
setting: Location description
pace: slow | medium | fast
trigger: when this cinematic plays (e.g., "before-level-1")
---
```

Below the front-matter, each `## Beat` heading is a single cinematic frame:

```markdown
## Beat 1
text: "Dialogue or narration text"
speaker: character-id | narrator
mood: calm | excited | angry | sad | mysterious
duration: 4000
```

The engine reads these and drives the on-canvas cinematic renderer.

## Chapter Order

| # | File | Character | Trigger |
|---|------|-----------|---------|
| 1 | `01-kraken-awakens.md` | Krakenor | Game start / before level 1 |
| 2 | `02-old-fisherman.md` | Captain Eldar | Before level 2 |
| 3 | `03-village-elder.md` | Elder Maren | Before level 3 |
| 4 | `04-brave-child.md` | Young Pip | Before level 4 |
| 5 | `05-sea-witch.md` | Syrena | Before level 5 |
| 6 | `06-lighthouse-keeper.md` | Old Barnaby | Before level 6 |
| 7 | `07-pirate-queen.md` | Captain Vex | Mid-game (after level 3 complete) |
| 8 | `08-krakenor-dream.md` | Krakenor (inner) | After first game over |
| 9 | `09-coral-spirit.md` | Luminara | Before final level |
| 10 | `10-epilogue.md` | Narrator | After beating all levels |
