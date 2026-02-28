# Asset Requirements — Kraken Memory-Smash

> All visual assets follow the pixel-art style guide from `knowledge/art-direction.md`.
> Primary asset source: [8bitcn.com](https://8bitcn.com).

## Visual Assets

| Asset Key | File Path | Dimensions | Frames | Description |
|-----------|-----------|------------|--------|-------------|
| kraken-idle | assets/sprites/kraken-idle.png | 64×64 | 4 | Kraken idle animation, bobbing in ocean |
| kraken-smash | assets/sprites/kraken-smash.png | 64×64 | 6 | Kraken smash animation, tentacle slam |
| house-wood | assets/sprites/house-wood.png | 32×32 | 1 | Wooden house, brown, simple |
| house-stone | assets/sprites/house-stone.png | 32×32 | 1 | Stone house, gray, reinforced |
| house-tower | assets/sprites/house-tower.png | 32×48 | 1 | Tower house, tall, medieval |
| ocean | assets/tiles/ocean.png | 32×32 | 2 | Animated ocean tile |
| shore | assets/tiles/shore.png | 32×32 | 1 | Beach/shore tile |
| btn-start | assets/ui/btn-start.png | 200×60 | 1 | Start button pixel art |
| panel | assets/ui/panel.png | 300×200 | 1 | UI panel background |

## Pixel Art Style Notes

- **Base tile size:** 16–32px base tiles, scaled 2–4× for display
- **Style:** Chunky pixel art with 1px dark outlines on characters and interactive elements
- **Colour palette:** ~32 colours — ocean blues, warm wood tones, bright highlight yellow/green, red for errors
- **Mood:** Playful, cartoonish, slightly silly — the Kraken is cute, not scary
- **Rendering:** Canvas 2D with `imageSmoothingEnabled = false` and CSS `image-rendering: pixelated`
- **Format:** PNG with alpha (24-bit + alpha channel)
- **Naming:** lowercase, kebab-case, `entity-state.png` format
- **Primary asset source:** [8bitcn.com](https://8bitcn.com) — source pixel-art sprites and tiles from here, then adapt to the game's palette and dimensions as needed
