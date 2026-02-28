# Cinematic Graphics

> All cinematic visuals are **procedurally generated on the canvas** at runtime.
> This folder contains the generator modules — no external image files.
> This follows the project's zero-dependency, pure-browser-API philosophy.

## Modules

| File | What It Generates |
|------|-------------------|
| `portraits.js` | Character portrait sprites (pixel-art block style) |
| `backgrounds.js` | Scene backgrounds with mood-based palettes |
| `effects.js` | Cinematic visual effects (particles, fades, glows) |
| `textbox.js` | Text box frame and decoration graphics |

All generators produce `HTMLCanvasElement` or draw directly to a `CanvasRenderingContext2D`.
