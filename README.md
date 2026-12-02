# SOLAR GLAIVE — Celestial Foundry Arcade

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/ardimakefun/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/ardimakefun/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original static HTML5 Canvas arcade game built for the [make.fun "Make the best arcade game"](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty (`best-arcade-game-20261201-2000`).

## Gameplay & Core Hook
Pilot the Sun-Craft across a celestial obsidian arena and wield a tethered **Solar Glaive** boomerang blade:
- **Throw & Curve**: Launch your Solar Glaive toward the cursor (`Left Click` or `Space`), steer your craft to curve its tethered return arc through clusters of foes, and click/press again for instant manual recall.
- **Wall Bank Boost**: Ricocheting the Glaive off arena walls overcharges its blades (`BANK BOOST!`), expanding its radius, piercing shielded Bastions, and awarding `1.5×` kill score.
- **Perfect Catch & Combo (`×1`–`×8`)**: Catching your returning blade while moving or after multi-hits triggers an Overcharged throw and raises your multiplier.
- **Close Graze & Solar Nova (`E` / `Shift` / `Right-Click`)**: Skimming near enemies or Sniper lances builds your **Solar Nova** charge; unleash it at 100% to vaporize projectiles and shatter foes into Aether Shards.

## Controls
- **Move**: `WASD` or `Arrow Keys`
- **Aim**: Mouse Cursor
- **Throw / Recall Glaive**: `Left Click` or `Space`
- **Phase Dash**: `Shift`
- **Solar Nova Burst**: `E` or `Right Click`
- **Pause / Resume**: `P`, `Escape` (or click canvas while paused)
- **Instant Restart**: `R` (or `Enter` / Click on Game Over)
- **Mute SFX**: `M`

## Local Run & Verification
```bash
# 1. Play locally on http://localhost:8080
node serve.ts

# 2. Verify make.fun packaging & determinism
MAKEFUN_OUTPUT_DIR=out1 node main.ts
MAKEFUN_OUTPUT_DIR=out2 node main.ts
diff -qr out1 out2
```
