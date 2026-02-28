---
connects_to:
  - ../plans/architecture.md
purpose: "Define asset attribution workflow, licensing checklist, CREDITS.md conventions, and legal compliance for Kraken Memory-Smash"
owner: "claude"
last_updated: "2026-02-28"
---

# Legal & Attribution Knowledge

## Summary

Kraken Memory-Smash uses third-party assets (pixel art from 8bitcn.com, fonts from Google Fonts, and potentially audio samples from freesound.org). This file defines the legal compliance workflow: how to verify licences before inclusion, how to document attribution in `CREDITS.md`, and how to handle ambiguous or restrictive licences. Following these guidelines prevents legal issues and respects asset creators.

---

## Architecture Hooks

| Architecture Section | How This File Supports It |
|----------------------|---------------------------|
| §14 Legal / Attribution Notes — Licensing | Expands the licence verification process into a repeatable workflow |
| §14 Legal / Attribution Notes — CREDITS.md | Defines the exact template and maintenance rules for CREDITS.md |
| §14 Legal / Attribution Notes — Process | Step-by-step attribution workflow for every asset added |

---

## Guidelines

### Acceptable Licences

| Licence | Can Use? | Attribution Required? | Modifications Allowed? |
|---------|----------|----------------------|----------------------|
| **CC0 (Public Domain)** | ✅ Yes | No (but appreciated) | ✅ Yes |
| **CC-BY 4.0** | ✅ Yes | ✅ Yes — must credit author | ✅ Yes |
| **CC-BY-SA 4.0** | ⚠️ Conditional | ✅ Yes | ✅ Yes (share-alike: derivatives must use same licence) |
| **MIT** | ✅ Yes | ✅ Yes — include licence text | ✅ Yes |
| **OFL (Open Font Licence)** | ✅ Yes | ✅ Yes — credit in CREDITS.md | ✅ Yes (cannot sell font alone) |
| **CC-BY-NC** | ❌ No | — | — (non-commercial restriction is too vague) |
| **CC-BY-ND** | ❌ No | — | — (no derivatives = can't modify) |
| **All Rights Reserved** | ❌ No | — | — |
| **No licence stated** | ❌ No | — | — (assume restrictive) |

**Rule**: If a licence is unclear or unlisted, **do not use the asset**. Use a placeholder and file a TODO.

### Attribution Workflow

For **every** external asset (image, sound, font):

```
1. FIND the asset on its source site.
2. LOCATE the licence information on the asset page.
3. SCREENSHOT the licence info (save in a local notes folder for reference).
4. VERIFY the licence is in the "acceptable" list above.
5. DOWNLOAD the asset.
6. RENAME to project naming convention (see art-direction.md).
7. RECORD in CREDITS.md immediately (before committing).
8. NOTE any modifications you plan to make.
9. COMMIT the asset and CREDITS.md update together.
```

**Never commit an asset without updating CREDITS.md in the same commit.**

### CREDITS.md Template

This file lives at the project root: `kraken-memory-smash/CREDITS.md`

```markdown
# Credits & Attribution

This file documents all third-party assets used in Kraken Memory-Smash.

## Visual Assets

| Asset | File | Source | Author | Licence | Modifications |
|-------|------|--------|--------|---------|---------------|
| Kraken sprite sheet | kraken-sheet.png | https://8bitcn.com/... | Author Name | CC-BY-4.0 | Recoloured tentacles to purple |
| House tiles | house-sheet.png | https://8bitcn.com/... | Author Name | CC0 | None |
| Ocean background | ocean-bg.png | https://8bitcn.com/... | Author Name | CC-BY-4.0 | Tiled and colour-adjusted |

## Audio

All audio in this project is **100% procedural** — generated at runtime via the Web Audio API. There are no `.wav` files or external audio assets. No third-party audio attribution is needed.

| Sound | Implementation | Notes |
|-------|---------------|-------|
| All 8 SFX | Procedural (Web Audio API) | See `sound-design.md` for recipes |
| All music tracks | Procedural (MusicEngine) | See `music-design.md` for composition |

## Fonts

| Font | Source | Author | Licence |
|------|--------|--------|---------|
| Press Start 2P | https://fonts.google.com/specimen/Press+Start+2P | CodeMan38 | OFL (SIL Open Font Licence) |

## Tools & Libraries

| Tool | Purpose | Licence |
|------|---------|---------|
| Vite | Bundler / dev server | MIT |
| Vitest | Test runner | MIT |
| ESLint | Linter | MIT |
| Prettier | Formatter | MIT |

## Procedural Audio

The following sounds are generated procedurally using the Web Audio API and are original to this project:
- Success chime
- Error buzzer
- Tentacle slam
- UI click
- Level fanfare
- Show pip
```

### 8bitcn.com Specific Guidance

- **Browse**: Visit [8bitcn.com](https://www.8bitcn.com) and search for relevant assets (monsters, buildings, ocean, UI elements).
- **Check each asset's page** for licence information. Licences may vary per asset.
- **Do not scrape or bulk download** — manually select assets that fit the game's style.
- **Do not hotlink** — download assets and serve them locally from `assets/`.
- **Do not copy site content** (text, descriptions, code) — only use the art assets under their stated licence.
- **If the site doesn't specify a licence** for a particular asset, contact the site owner or use a placeholder instead.

### In-Game Credits

The game menu should include a "Credits" button or link that:

1. Opens a credits screen (rendered on canvas) listing all attributions.
2. Or links to the `CREDITS.md` file (if hosted as a web page).

This is **required** for CC-BY licenced assets — the attribution must be visible to end users, not just in the source code.

### Font Licensing

- **Press Start 2P** is under OFL (SIL Open Font Licence).
- OFL allows use in any project, including commercial, as long as the font is not sold by itself.
- Credit in CREDITS.md and optionally in the in-game credits screen.
- Load via Google Fonts CDN or self-host the `.woff2` file.

---

## Decisions & Defaults

| Decision | Default | Rationale |
|----------|---------|-----------|
| Primary asset source | 8bitcn.com | Project requirement; pixel art style |
| Fallback for missing assets | Magenta placeholder | Visible marker for TODO items |
| Acceptable licences | CC0, CC-BY, MIT, OFL | Permissive; allow modification and redistribution |
| Rejected licences | CC-BY-NC, CC-BY-ND, All Rights Reserved, unlicensed | Too restrictive or legally risky |
| CREDITS.md location | Project root | Standard convention; easy to find |
| In-game credits | Required (Credits button in menu) | CC-BY requires visible attribution |
| Attribution timing | Same commit as asset | Prevents "add attribution later" from being forgotten |

---

## Pitfalls

1. **"I'll add attribution later"** — This is how assets end up unlicensed in production. Record in CREDITS.md **before** committing the asset.
2. **Assuming all assets on a site share one licence** — Individual assets may have different licences. Check each one.
3. **Hotlinking assets** — Loading images directly from 8bitcn.com in production is unreliable (they can change URLs or block hotlinking) and may violate terms. Always download and self-host.
4. **No visible attribution for CC-BY** — Having credits only in the source code is insufficient for CC-BY compliance. The end user must be able to see attribution (in-game credits screen).
5. **Using NC-licenced assets in a "free" game** — Even if the game itself is free, NC licences are ambiguous about promotional use, portfolio use, etc. Avoid them entirely.
6. **Modifying ND-licenced assets** — "No Derivatives" means you cannot change the asset at all — not even resizing. Never use ND assets.
7. **Forgetting tool attributions** — Open-source tools like Vite and Vitest have licences too. Include them in CREDITS.md for completeness and good practice.

---

## Checklists

### Per-Asset Verification (run for every new asset)
- [ ] Asset page on source site has been located
- [ ] Licence is clearly stated on the asset page
- [ ] Licence is in the acceptable list (CC0, CC-BY, MIT, OFL)
- [ ] Asset downloaded locally (not hotlinked)
- [ ] File renamed to project naming convention
- [ ] CREDITS.md updated with: asset name, file name, source URL, author, licence, modifications
- [ ] Asset and CREDITS.md committed together
- [ ] If CC-BY: in-game credits screen includes this attribution

### CREDITS.md Review (run before each release)
- [ ] Every file in `assets/` has a corresponding entry in CREDITS.md
- [ ] Every file in `audio/sfx/` has a corresponding entry in CREDITS.md
- [ ] All source URLs are still valid (not broken links)
- [ ] All author names are correct
- [ ] All licence types are correct
- [ ] Modifications column accurately describes changes
- [ ] Tools & Libraries section is up to date
- [ ] Procedural Audio section lists all generated sounds

### In-Game Credits
- [ ] Credits button/link exists on the menu screen
- [ ] Credits screen displays all CC-BY attributions
- [ ] Credits screen is scrollable if content is long
- [ ] Credits screen has a "Back" button to return to menu

### Legal Compliance Final Check
- [ ] No assets with unclear or missing licences in the build
- [ ] No CC-BY-NC or CC-BY-ND assets in the build
- [ ] No hotlinked external assets
- [ ] All CC-BY assets have visible end-user attribution
- [ ] OFL fonts are not sold independently

---

## Mini Examples

### Checking a licence before adding an asset

```
1. Visit https://8bitcn.com/assets/kraken-sprite
2. Look for licence tag: "CC-BY-4.0" ✅
3. Author: "PixelArtist42"
4. Download: kraken-sprite-v2.png
5. Rename: kraken-sheet.png
6. Add to CREDITS.md:
   | Kraken sprite sheet | kraken-sheet.png | https://8bitcn.com/assets/kraken-sprite | PixelArtist42 | CC-BY-4.0 | Recoloured tentacles |
7. git add assets/sprites/kraken-sheet.png CREDITS.md
8. git commit -m "Add Kraken sprite sheet (CC-BY-4.0, PixelArtist42)"
```

### Handling an unlicensed asset

```
1. Visit https://8bitcn.com/assets/cool-house
2. No licence information found ❌
3. DO NOT download or use.
4. Instead: create placeholder
   - Generate magenta rectangle (64x64)
   - Save as house-sheet.png
   - Add TODO comment: "Replace with properly licenced house sprite"
5. Add to CREDITS.md:
   | House tiles (placeholder) | house-sheet.png | N/A | Self-generated | N/A | Magenta placeholder — TODO: replace |
```

### In-game credits rendering

```js
function drawCreditsScreen(ctx) {
  ctx.fillStyle = '#0a0a2e';
  ctx.fillRect(0, 0, 480, 720);

  ctx.fillStyle = '#ffffff';
  ctx.font = '16px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CREDITS', 240, 40);

  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  const credits = [
    'Kraken sprite by PixelArtist42 (CC-BY-4.0)',
    '  Source: 8bitcn.com',
    '',
    'House tiles by TileSmith (CC0)',
    '  Source: 8bitcn.com',
    '',
    'Press Start 2P font by CodeMan38 (OFL)',
    '  Source: Google Fonts',
    '',
    'Built with Vite (MIT) and Vitest (MIT)',
  ];

  credits.forEach((line, i) => {
    ctx.fillText(line, 20, 80 + i * 18);
  });
}
```
