// Wave director, edge spawn formations, readable telegraphs, and enemy behaviors.

import { ARENA } from './config.js';
import { acquireSlot } from './entities.js';

function randomPerimeterPoint(prng, ship, minDistance = 260) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const side = prng.int(0, 3);
    let x = 0;
    let y = 0;
    if (side === 0) {
      x = prng.range(ARENA.left + 32, ARENA.right - 32);
      y = ARENA.top + 26;
    } else if (side === 1) {
      x = ARENA.right - 26;
      y = prng.range(ARENA.top + 32, ARENA.bottom - 32);
    } else if (side === 2) {
      x = prng.range(ARENA.left + 32, ARENA.right - 32);
      y = ARENA.bottom - 26;
    } else {
      x = ARENA.left + 26;
      y = prng.range(ARENA.top + 32, ARENA.bottom - 32);
    }
    if (Math.hypot(x - ship.x, y - ship.y) >= minDistance) {
      return { x, y };
    }
  }
  const fallbackX = ship.x < (ARENA.left + ARENA.right) * 0.5 ? ARENA.right - 36 : ARENA.left + 36;
  const fallbackY = prng.range(ARENA.top + 50, ARENA.bottom - 50);
  return { x: fallbackX, y: fallbackY };
}

function initEnemy(slot, kind, x, y, prng, wave) {
  slot.active = true;
  slot.kind = kind;
  slot.x = x;
  slot.y = y;
  slot.vx = 0;
  slot.vy = 0;
  slot.angle = 0;
  slot.spin = prng.range(-3, 3);
  slot.phase = prng.range(0, Math.PI * 2);
  slot.timer = 0;
  slot.state = 'move';
  slot.aimX = x;
  slot.aimY = y;
  slot.cx = x;
  slot.cy = y;
  slot.orbitRadius = 48;
  slot.orbitAngle = 0;
  slot.pairId = 0;
  slot.shieldAngle = 0;
  slot.hitFlash = 0;
  slot.grazeLock = 0;

  if (kind === 'dart') {
    slot.radius = 18;
    slot.hp = 1;
    slot.maxHp = 1;
  } else if (kind === 'orbiter') {
    slot.radius = 17;
    slot.hp = 1;
    slot.maxHp = 1;
  } else if (kind === 'sniper') {
    slot.radius = 21;
    slot.hp = 1;
    slot.maxHp = 1;
    slot.timer = prng.range(0.6, 1.1);
  } else if (kind === 'charger') {
    slot.radius = 22;
    slot.hp = 1;
    slot.maxHp = 1;
    slot.state = 'approach';
    slot.timer = 0.65;
  } else if (kind === 'bastion') {
    slot.radius = 26;
    slot.hp = wave >= 4 ? 3 : 2;
    slot.maxHp = slot.hp;
  } else if (kind === 'titan') {
    slot.radius = 48;
    slot.hp = 10 + Math.floor(wave / 3) * 2;
    slot.maxHp = slot.hp;
    slot.state = 'telegraph';
    slot.timer = 0.52;
  }
}

export function spawnCrucibleTitan(state, prng) {
  for (let i = 0; i < state.enemies.length; i += 1) {
    if (state.enemies[i].active && state.enemies[i].kind === 'titan') return null;
  }
  const slot = acquireSlot(state.enemies);
  if (!slot) return null;
  const cx = (ARENA.left + ARENA.right) * 0.5;
  const x = state.ship.x < cx ? ARENA.right - 220 : ARENA.left + 220;
  const y = 410;
  initEnemy(slot, 'titan', x, y, prng, state.wave);
  return slot;
}

export function spawnEnemyFormation(state, prng, attractOnly = false) {
  const wave = attractOnly ? 2 : state.wave;
  const roll = prng.next();

  if (wave === 1 || roll < 0.42) {
    const count = Math.min(4, 2 + Math.floor(wave * 0.5));
    const anchor = randomPerimeterPoint(prng, state.ship, 290);
    for (let i = 0; i < count; i += 1) {
      const slot = acquireSlot(state.enemies);
      if (!slot) break;
      const offsetX = prng.range(-48, 48);
      const offsetY = prng.range(-48, 48);
      const px = Math.min(ARENA.right - 28, Math.max(ARENA.left + 28, anchor.x + offsetX));
      const py = Math.min(ARENA.bottom - 28, Math.max(ARENA.top + 28, anchor.y + offsetY));
      initEnemy(slot, 'dart', px, py, prng, wave);
    }
    return;
  }

  if (wave >= 2 && roll < 0.66) {
    const anchor = randomPerimeterPoint(prng, state.ship, 310);
    const pairId = state.director.pairCounter++;
    const baseAngle = prng.range(0, Math.PI * 2);
    const dirAngle = Math.atan2(state.ship.y - anchor.y, state.ship.x - anchor.x);
    const drift = 105 + wave * 12;
    for (let k = 0; k < 2; k += 1) {
      const slot = acquireSlot(state.enemies);
      if (!slot) break;
      const orbAngle = baseAngle + k * Math.PI;
      const r = 46;
      initEnemy(
        slot,
        'orbiter',
        anchor.x + Math.cos(orbAngle) * r,
        anchor.y + Math.sin(orbAngle) * r,
        prng,
        wave,
      );
      slot.cx = anchor.x;
      slot.cy = anchor.y;
      slot.vx = Math.cos(dirAngle) * drift;
      slot.vy = Math.sin(dirAngle) * drift;
      slot.orbitRadius = r;
      slot.orbitAngle = orbAngle;
      slot.pairId = pairId;
    }
    return;
  }

  if (wave >= 2 && roll < 0.84) {
    const anchor = randomPerimeterPoint(prng, state.ship, 320);
    const slot = acquireSlot(state.enemies);
    if (slot) {
      initEnemy(slot, 'sniper', anchor.x, anchor.y, prng, wave);
    }
    return;
  }

  if (wave >= 3 && roll < 0.94) {
    const anchor = randomPerimeterPoint(prng, state.ship, 320);
    const slot = acquireSlot(state.enemies);
    if (slot) {
      initEnemy(slot, 'charger', anchor.x, anchor.y, prng, wave);
    }
    return;
  }

  if (wave >= 3) {
    const anchor = randomPerimeterPoint(prng, state.ship, 330);
    const slot = acquireSlot(state.enemies);
    if (slot) {
      initEnemy(slot, 'bastion', anchor.x, anchor.y, prng, wave);
    }
  }
}

export function spawnSpecialPickup(state, prng, forcedKind = null) {
  const slot = acquireSlot(state.pickups);
  if (!slot) return;
  const kind = forcedKind || (state.ship.shield ? 'crown' : prng.chance(0.45) ? 'shield' : 'crown');
  slot.active = true;
  slot.kind = kind;
  slot.x = prng.range(ARENA.left + 140, ARENA.right - 140);
  slot.y = prng.range(ARENA.top + 110, ARENA.bottom - 110);
  slot.vx = prng.range(-24, 24);
  slot.vy = prng.range(-24, 24);
  slot.radius = kind === 'shield' ? 18 : 17;
  slot.value = kind === 'crown' ? 400 : 150;
  slot.phase = prng.range(0, Math.PI * 2);
  slot.life = 13.0;
}

export function updateWaveDirector(state, dt, prng, attractOnly) {
  const dir = state.director;
  const speedFactor = Math.max(0.46, 1.18 - (state.wave - 1) * 0.14);

  dir.spawnTimer -= dt;
  if (dir.spawnTimer <= 0) {
    let activeCount = 0;
    for (let i = 0; i < state.enemies.length; i += 1) {
      if (state.enemies[i].active) activeCount += 1;
    }
    const maxAllowed = attractOnly ? 8 : Math.min(26, 9 + state.wave * 3);
    if (activeCount < maxAllowed) {
      spawnEnemyFormation(state, prng, attractOnly);
    }
    dir.spawnTimer = attractOnly ? 1.05 : speedFactor * prng.range(0.75, 1.08);
  }

  if (!attractOnly) {
    dir.pickupTimer -= dt;
    if (dir.pickupTimer <= 0) {
      spawnSpecialPickup(state, prng);
      dir.pickupTimer = prng.range(8.5, 12.0);
    }
  }
}

export function updateEnemies(state, dt, prng) {
  const ship = state.ship;
  const speedScale = 1 + (state.wave - 1) * 0.11;

  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.active) continue;

    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.grazeLock > 0) e.grazeLock = Math.max(0, e.grazeLock - dt);
    e.phase += dt * 3.2;

    const dx = ship.x - e.x;
    const dy = ship.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (e.kind === 'dart') {
      const targetAngle = Math.atan2(dy, dx);
      const weave = Math.sin(e.phase + i) * 0.45;
      const moveAngle = targetAngle + weave;
      const speed = 152 * speedScale;
      e.vx += (Math.cos(moveAngle) * speed - e.vx) * Math.min(1, dt * 4.5);
      e.vy += (Math.sin(moveAngle) * speed - e.vy) * Math.min(1, dt * 4.5);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.angle = Math.atan2(e.vy, e.vx);
    } else if (e.kind === 'orbiter') {
      e.cx += e.vx * dt;
      e.cy += e.vy * dt;
      if (e.cx < ARENA.left + 80 || e.cx > ARENA.right - 80) e.vx *= -1;
      if (e.cy < ARENA.top + 80 || e.cy > ARENA.bottom - 80) e.vy *= -1;
      e.orbitAngle += dt * 2.55 * speedScale;
      e.x = e.cx + Math.cos(e.orbitAngle) * e.orbitRadius;
      e.y = e.cy + Math.sin(e.orbitAngle) * e.orbitRadius;
      e.angle = e.orbitAngle + Math.PI * 0.5;
    } else if (e.kind === 'sniper') {
      if (e.state === 'move') {
        const desiredDist = 360;
        const moveSign = dist > desiredDist ? 1 : dist < 240 ? -0.8 : 0;
        const speed = 115 * speedScale;
        e.vx = (dx / dist) * speed * moveSign;
        e.vy = (dy / dist) * speed * moveSign;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.angle = Math.atan2(dy, dx);
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'aiming';
          e.timer = 1.08;
          e.aimX = ship.x;
          e.aimY = ship.y;
        }
      } else if (e.state === 'aiming') {
        if (e.timer > 0.28) {
          e.aimX += (ship.x - e.aimX) * Math.min(1, dt * 5.0);
          e.aimY += (ship.y - e.aimY) * Math.min(1, dt * 5.0);
          e.angle = Math.atan2(e.aimY - e.y, e.aimX - e.x);
        }
        e.timer -= dt;
        if (e.timer <= 0) {
          const bolt = acquireSlot(state.projectiles);
          if (bolt) {
            const shotAngle = Math.atan2(e.aimY - e.y, e.aimX - e.x);
            const boltSpeed = 460 + state.wave * 24;
            bolt.active = true;
            bolt.x = e.x + Math.cos(shotAngle) * 20;
            bolt.y = e.y + Math.sin(shotAngle) * 20;
            bolt.vx = Math.cos(shotAngle) * boltSpeed;
            bolt.vy = Math.sin(shotAngle) * boltSpeed;
            bolt.radius = 7;
            bolt.life = 3.2;
            bolt.color = '#ff428e';
            bolt.grazeLock = 0;
          }
          e.state = 'move';
          e.timer = prng.range(1.6, 2.3);
        }
      }
    } else if (e.kind === 'charger') {
      if (e.state === 'approach') {
        e.vx = (dx / dist) * 120 * speedScale;
        e.vy = (dy / dist) * 120 * speedScale;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.angle = Math.atan2(dy, dx);
        e.timer -= dt;
        if (e.timer <= 0 && dist < 520) {
          e.state = 'telegraph';
          e.timer = 0.72;
          e.aimX = ship.x;
          e.aimY = ship.y;
          e.angle = Math.atan2(e.aimY - e.y, e.aimX - e.x);
        }
      } else if (e.state === 'telegraph') {
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'dash';
          e.timer = 0.65;
          const dashSpeed = 590 + state.wave * 25;
          e.vx = Math.cos(e.angle) * dashSpeed;
          e.vy = Math.sin(e.angle) * dashSpeed;
        }
      } else if (e.state === 'dash') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'approach';
          e.timer = 0.95;
        }
      }
    } else if (e.kind === 'bastion') {
      const targetAngle = Math.atan2(dy, dx);
      let diff = targetAngle - e.shieldAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      e.shieldAngle += Math.max(-dt * 1.9, Math.min(dt * 1.9, diff));
      const speed = 82 * speedScale;
      e.vx = (dx / dist) * speed;
      e.vy = (dy / dist) * speed;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.angle = e.shieldAngle;
    } else if (e.kind === 'titan') {
      const centerX = (ARENA.left + ARENA.right) * 0.5 + Math.cos(state.time * 0.45) * 260;
      const centerY = (ARENA.top + ARENA.bottom) * 0.5 + Math.sin(state.time * 0.6) * 140;
      e.vx += ((centerX - e.x) * 1.15 - e.vx) * Math.min(1, dt * 2.5);
      e.vy += ((centerY - e.y) * 1.15 - e.vy) * Math.min(1, dt * 2.5);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.angle += dt * 1.15;
      e.shieldAngle -= dt * 1.4;
      e.timer -= dt;
      if (e.state === 'orbit' && e.timer <= 0) {
        e.state = 'telegraph';
        e.timer = 0.78;
      } else if (e.state === 'telegraph' && e.timer <= 0) {
        const spokes = 8;
        const baseA = e.angle;
        for (let s = 0; s < spokes; s += 1) {
          const bolt = acquireSlot(state.projectiles);
          if (!bolt) break;
          const a = baseA + (s / spokes) * Math.PI * 2;
          bolt.active = true;
          bolt.x = e.x + Math.cos(a) * (e.radius + 8);
          bolt.y = e.y + Math.sin(a) * (e.radius + 8);
          bolt.vx = Math.cos(a) * 310;
          bolt.vy = Math.sin(a) * 310;
          bolt.radius = 8;
          bolt.life = 3.4;
          bolt.color = '#ff8b2b';
          bolt.grazeLock = 0;
        }
        e.state = 'orbit';
        e.timer = 2.4;
      }
    }

    e.x = Math.min(ARENA.right - e.radius, Math.max(ARENA.left + e.radius, e.x));
    e.y = Math.min(ARENA.bottom - e.radius, Math.max(ARENA.top + e.radius, e.y));
  }
}
