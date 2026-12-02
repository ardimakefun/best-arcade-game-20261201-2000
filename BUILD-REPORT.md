# BUILD REPORT — SOLAR GLAIVE (`best-arcade-game-20261201-2000`)

## Game Summary
- **Title**: SOLAR GLAIVE — Celestial Foundry Arcade
- **Competition**: `best-arcade-game-20261201-2000` (Make the best arcade game)
- **Architecture**: Pure static HTML5 Canvas + ES Modules under `game/` with zero external libraries and zero network calls.
  - [game/index.html](game/index.html)
  - [game/src/config.js](game/src/config.js) — Arena geometry, wave names, dash/glaive/ship constants, event/input bitmasks, palette
  - [game/src/prng.js](game/src/prng.js) — Seeded deterministic Mulberry32 PRNG
  - [game/src/input.js](game/src/input.js) — Keyboard (`WASD`/Arrows/`Space`/`Shift`/`E`/`P`/`R`/`M`) + mouse pointer aim/click controller
  - [game/src/audio.js](game/src/audio.js) — Zero-dependency procedural Web Audio SFX engine
  - [game/src/entities.js](game/src/entities.js) — Pre-allocated object pools and initial world state
  - [game/src/patterns.js](game/src/patterns.js) — Wave director, enemy formations, laser/dash telegraphs, and **Crucible Titan** boss (Wave 3+)
  - [game/src/world.js](game/src/world.js) — Fixed-timestep 60Hz simulation, tethered boomerang physics, multi-slice bonuses, wall bank boosts, Phase Dash, graze, Solar Nova, popup clamping below Wave/Boss banners, and clean Game Over state
  - [game/src/render.js](game/src/render.js) — Celestial Foundry solar nebula & astrolabe backdrop, forge pylons, outlined high-contrast sprites, docked aim guide + reticle, clickable `PAUSE [P]` & `SFX [M]` HUD pills, Boss HP bar, and overlays
  - [game/src/showcase.js](game/src/showcase.js) — Deterministic real-sim showcase autopilot (`?shot=start|play|wave|end&seed=1`)
  - [game/src/main.js](game/src/main.js) — Bootstraps loop, `localStorage` best score, clickable HUD Pause/Mute dispatch, audio, and `window.__shotReady`

## Measured Screenshot Captures (`1280x800` JPEG, headless Chrome)
| File | Size (bytes) | Size (KiB) | Screen | Wave | Score | Lives |
|---|---:|---:|---|---:|---:|---:|
| `screenshots/1-start.jpg` | 105,711 | 103.2 | `title` | 1 | 0 | 3 |
| `screenshots/2-play.jpg` | 91,864 | 89.7 | `play` | 2 | 81,990 | 3 |
| `screenshots/3-wave.jpg` | 125,366 | 122.4 | `play` | 3 | 92,140 | 3 |
| `screenshots/4-end.jpg` | 80,357 | 78.5 | `over` | 4 | 156,890 | 0 |

All 4 screenshots are real browser renders verified under the `256 KiB` limit and visually checked both individually and in a `768px` contact-sheet preview for all 4 mandatory elements (score at top, lives/hearts + credits in top-right corner, wave number + Wave 3 Boss & Nova banner, Game Over with final score).

## Verification Results
- **Node runtime**: `v22.23.5` (matches Node 22.18+ requirement)
- **Network calls in `game/`**: `0` matches (`fetch|http|https|XMLHttpRequest|WebSocket`)
- **`vendor/makefun-game.ts` integrity**: Unmodified (`SHA-256: DC67187521B24025FF952F8C231485A6EB92D6D71D29EDD2A08154FFB4376129`)
- **Headless Chrome interactive playtest** (`title -> play -> move/throw/recall/dash/mute -> pause -> click resume -> restart`, plus HUD `PAUSE [P]` & `SFX [M]` click test): **PASS** (`0` console errors, `0` page errors)
- **Simulation invariants check** (`dashInvuln` separation `0.223s` with `invuln=0`, `lives` clamped at `0`, single `EVT_GAMEOVER` emission (`damageEvents=3`, `gameOverEvents=1`, `extraGameOver=0`), frozen score after game over, clean `reset()`): **PASS**
- **`MAKEFUN_OUTPUT_DIR=out1 node main.ts` vs `out2`**: Exit codes `0, 0`; `0` file/hash differences across `16` output files (`dossier.json`: `653,134` bytes, `text`: `111,095` bytes, `4` images, `cover=0`)
