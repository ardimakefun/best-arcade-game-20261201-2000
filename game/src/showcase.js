// Deterministic real-physics showcase runner for ?shot=start|play|wave|end&seed=1.
// Runs the actual Solar Glaive simulation forward via an intelligent autopilot.

import { ARENA, EVT_GAMEOVER, EVT_KILL, EVT_WAVE, FIXED_DT } from './config.js';

export const SHOWCASE_SHOTS = Object.freeze(['start', 'play', 'wave', 'end']);

export function isShowcaseShot(name) {
  return SHOWCASE_SHOTS.includes(name);
}

function computePilot(state, mode) {
  const ship = state.ship;
  let fx = 0;
  let fy = 0;
  let throwPressed = false;
  let novaPressed = false;

  if (mode === 'reckless') {
    let target = null;
    let bestD = Infinity;
    for (let i = 0; i < state.enemies.length; i += 1) {
      const e = state.enemies[i];
      if (!e.active) continue;
      const d = Math.hypot(e.x - ship.x, e.y - ship.y);
      if (d < bestD) {
        bestD = d;
        target = e;
      }
    }
    if (target) {
      fx = target.x - ship.x;
      fy = target.y - ship.y;
    } else {
      fx = (ARENA.left + ARENA.right) * 0.5 - ship.x;
      fy = (ARENA.top + ARENA.bottom) * 0.5 - ship.y;
    }
    const len = Math.hypot(fx, fy) || 1;
    return {
      moveX: fx / len,
      moveY: fy / len,
      aimX: ship.x + fx,
      aimY: ship.y + fy,
      hasPointerAim: true,
      throwPressed: false,
      novaPressed: false,
      dashPressed: false,
    };
  }

  // Gentle figure-8 anchor keeps action centered in the arena
  const cx = (ARENA.left + ARENA.right) * 0.5;
  const cy = (ARENA.top + ARENA.bottom) * 0.5;
  const anchorX = cx + Math.cos(state.time * 0.75) * 210;
  const anchorY = cy + Math.sin(state.time * 1.15) * 125;
  fx += (anchorX - ship.x) * 0.012;
  fy += (anchorY - ship.y) * 0.012;

  // Chase pickups when safe
  let nearestPickup = null;
  let nearestPickupDist = 280;
  for (let i = 0; i < state.pickups.length; i += 1) {
    const pu = state.pickups[i];
    if (!pu.active) continue;
    const d = Math.hypot(pu.x - ship.x, pu.y - ship.y);
    if (d < nearestPickupDist) {
      nearestPickupDist = d;
      nearestPickup = pu;
    }
  }
  if (nearestPickup) {
    const dx = nearestPickup.x - ship.x;
    const dy = nearestPickup.y - ship.y;
    const d = Math.hypot(dx, dy) || 1;
    fx += (dx / d) * 1.25;
    fy += (dy / d) * 1.25;
  }

  // Evasion from threats and bolts while seeking good glaive targets
  let aimTarget = null;
  let bestTargetScore = -Infinity;
  let nearbyThreatCount = 0;

  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.active) continue;
    const dx = ship.x - e.x;
    const dy = ship.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (dist < 240) nearbyThreatCount += 1;
    if (dist < 190) {
      const push = Math.pow((190 - dist) / 190, 2) * 5.6;
      fx += (dx / dist) * push;
      fy += (dy / dist) * push;
    }

    const score = 620 - dist + (e.kind === 'sniper' || e.kind === 'charger' ? 120 : 0);
    if (score > bestTargetScore) {
      bestTargetScore = score;
      aimTarget = e;
    }
  }

  for (let i = 0; i < state.projectiles.length; i += 1) {
    const b = state.projectiles[i];
    if (!b.active) continue;
    const dx = ship.x - b.x;
    const dy = ship.y - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 145) {
      const push = Math.pow((145 - dist) / 145, 2) * 6.4;
      fx += (dx / dist) * push;
      fy += (dy / dist) * push;
    }
  }

  if (ship.x < ARENA.left + 90) fx += 2.0;
  if (ship.x > ARENA.right - 90) fx -= 2.0;
  if (ship.y < ARENA.top + 90) fy += 2.0;
  if (ship.y > ARENA.bottom - 90) fy -= 2.0;

  const mag = Math.hypot(fx, fy);
  if (mag > 1) {
    fx /= mag;
    fy /= mag;
  }

  const aimX = aimTarget ? aimTarget.x : cx + Math.cos(state.time * 1.4) * 240;
  const aimY = aimTarget ? aimTarget.y : cy + Math.sin(state.time * 1.4) * 140;

  if (state.glaive.mode === 'docked' && aimTarget && mode !== 'attract_build' && mode !== 'attract') {
    throwPressed = true;
  }

  if (mode === 'play_nova' && ship.novaCharge >= 100 && nearbyThreatCount >= 2) {
    novaPressed = true;
  }

  const dashPressed =
    mode !== 'attract' && ship.dashCooldown <= 0 && nearbyThreatCount >= 2 && (Math.floor(state.time * 4) % 9 === 0);

  return {
    moveX: fx,
    moveY: fy,
    aimX,
    aimY,
    hasPointerAim: true,
    throwPressed,
    novaPressed,
    dashPressed,
  };
}

function countActiveEnemies(state) {
  let n = 0;
  for (let i = 0; i < state.enemies.length; i += 1) {
    if (state.enemies[i].active) n += 1;
  }
  return n;
}

function hasSniperAiming(state) {
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (e.active && e.kind === 'sniper' && e.state === 'aiming' && e.timer > 0.14 && e.x > 90 && e.x < 1190) return true;
  }
  return false;
}

function hasFreshPopup(state) {
  for (let i = 0; i < state.popups.length; i += 1) {
    const p = state.popups[i];
    if (p.active && p.life > 0.42) return true;
  }
  return false;
}

function hasClearTitleBand(state) {
  const cx = ARENA.width * 0.5;
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.active) continue;
    // Leave generous top & vertical buffer so 0.25s drift never clips "SOLAR GLAIVE" or subtitle
    if (e.y < 325 && Math.abs(e.x - cx) < 460) return false;
    if (e.vy < 0 && e.y < 365 && Math.abs(e.x - cx) < 460) return false;
    if (e.y > 590 && Math.abs(e.x - cx) < 420) return false;
  }
  return true;
}

function hasBalancedStartField(state) {
  const cx = ARENA.width * 0.5;
  let left = 0;
  let right = 0;
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.active || e.y < 290 || e.y > 620) continue;
    if (e.x < cx - 60) left += 1;
    else if (e.x > cx + 60) right += 1;
  }
  return left >= 2 && right >= 2;
}

export function runShowcaseShot(name, world) {
  world.reset();
  const s = world.state;

  if (name === 'start') {
    // Let varied enemies frame both sides of the mid-lower arena with a spotless title band, then throw Glaive
    world.stepSeconds(4.8, (st) => computePilot(st, 'attract_build'), true);
    for (let t = 0; t < 540; t += 1) {
      world.step(FIXED_DT, computePilot(s, 'attract_build'), true);
      if (
        s.glaive.mode === 'docked' &&
        s.ship.y >= 360 &&
        s.ship.y <= 530 &&
        countActiveEnemies(s) >= 6 &&
        hasBalancedStartField(s) &&
        hasClearTitleBand(s)
      ) {
        break;
      }
    }
    let targetX = s.ship.x > 640 ? 320 : 960;
    let targetY = 470;
    for (let i = 0; i < s.enemies.length; i += 1) {
      const e = s.enemies[i];
      if (e.active && Math.abs(e.x - s.ship.x) > 180 && e.y >= 360 && e.y <= 550) {
        targetX = e.x;
        targetY = e.y;
        break;
      }
    }
    world.step(
      FIXED_DT,
      {
        moveX: 0.4,
        moveY: 0.08,
        aimX: targetX,
        aimY: targetY,
        hasPointerAim: true,
        throwPressed: true,
        novaPressed: false,
        dashPressed: false,
      },
      true,
    );
    world.stepSeconds(0.24, (st) => computePilot(st, 'attract'), true);
    return { screen: 'title', best: 0 };
  }

  if (name === 'play') {
    // Advance into Wave 2 combat and snap when Sniper telegraph + active Glaive combat align
    const minTicks = Math.round(18.5 / FIXED_DT);
    const maxTicks = Math.round(31.5 / FIXED_DT);
    for (let i = 0; i < maxTicks; i += 1) {
      const ev = world.step(FIXED_DT, computePilot(s, 'play'), false);
      if (s.gameOver) break;
      if (
        i >= minTicks &&
        ((ev & EVT_KILL) || hasFreshPopup(s)) &&
        s.glaive.mode !== 'docked' &&
        countActiveEnemies(s) >= 4 &&
        hasSniperAiming(s)
      ) {
        break;
      }
    }
    return { screen: s.gameOver ? 'over' : 'play', best: s.score };
  }

  if (name === 'wave') {
    // Reach Wave 3 ("WAVE 3 — MAGMA VORTEX"), let Crucible Titan project volley, then pop Solar Nova
    const maxTicks = Math.round(40.0 / FIXED_DT);
    let hitWave3 = false;
    for (let i = 0; i < maxTicks; i += 1) {
      const ev = world.step(FIXED_DT, computePilot(s, 'play'), false);
      if (s.gameOver) break;
      if ((ev & EVT_WAVE) && s.wave >= 3) {
        hitWave3 = true;
        break;
      }
    }
    if (hitWave3 && !s.gameOver) {
      world.stepSeconds(0.68, (st) => computePilot(st, 'play'), false);
      for (let t = 0; t < 15 && s.hitStop > 0; t += 1) {
        world.step(FIXED_DT, computePilot(s, 'play'), false);
      }
      s.ship.novaCharge = 100;
      world.step(FIXED_DT, { ...computePilot(s, 'play_nova'), novaPressed: true }, false);
      world.stepSeconds(0.18, (st) => computePilot(st, 'play'), false);
    }
    return { screen: s.gameOver ? 'over' : 'play', best: s.score };
  }

  if (name === 'end') {
    // Play well into Wave 4 (higher final score than Wave shot) before colliding naturally
    const buildTicks = Math.round(44.5 / FIXED_DT);
    for (let i = 0; i < buildTicks; i += 1) {
      world.step(FIXED_DT, computePilot(s, 'play_nova'), false);
      if (s.gameOver) break;
    }

    const recklessMax = Math.round(45.0 / FIXED_DT);
    for (let i = 0; i < recklessMax && !s.gameOver; i += 1) {
      const ev = world.step(FIXED_DT, computePilot(s, 'reckless'), false);
      if (ev & EVT_GAMEOVER) break;
    }
    return { screen: 'over', best: s.score };
  }

  return { screen: 'title', best: 0 };
}
