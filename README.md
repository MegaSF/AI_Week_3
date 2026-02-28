# Kraken Memory-Smash

A browser-based memory game where you teach a friendly Kraken which coastal houses to smash. Built with vanilla JavaScript, Canvas 2D, and Web Audio API.

This is for Spring into AI Challenge 2026.

## How to Play

- **Watch the sequence** — The game highlights houses in order. Pay close attention!
- **Repeat from memory** — Tap the houses in the same order to direct the Kraken's tentacles.
- **Level up** — Each round adds more houses and longer sequences. How far can you go?
- **Don't slip up** — You get 2 mistakes per round before the Kraken gets confused and the game ends.

## Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Project Structure

```
kraken-memory-smash/
├── index.html              # Entry point
├── package.json            # Dependencies & scripts
├── vite.config.js          # Vite configuration
├── src/
│   ├── main.js             # Bootstrap & wiring
│   ├── game.js             # Game class & loop
│   ├── scenes/             # Game scenes (Menu, Show, Attempt, Result, etc.)
│   ├── entities/           # Game entities (Kraken, House, Effect)
│   ├── systems/            # Core systems (Renderer, Input, Audio, AssetLoader)
│   ├── logic/              # Pure game logic (sequence, difficulty, scoring)
│   └── utils/              # Constants & helpers
├── assets/
│   ├── sprites/            # Character & object sprites
│   ├── tiles/              # Background tiles
│   ├── ui/                 # UI elements
│   └── effects/            # Particle sprites
├── audio/
│   ├── sfx/                # Sound effects
│   └── music/              # Music tracks
├── knowledge/              # Design & reference documents
├── plans/                  # Architecture & build plans
├── CREDITS.md              # Asset attribution
└── README.md               # This file
```

## Credits

See [CREDITS.md](./CREDITS.md) for full attribution of all visual assets, audio, fonts, and tools.

## License

MIT
