// Deterministic 60Hz arcade simulation for Solar Glaive: tethered boomerang physics,
// wall bank boosts, graze risk-scoring, Solar Nova burst, and clean game-over state.

import {
  ARENA,
  COMBO_DECAY_SEC,
  EVT_BOUNCE,
  EVT_BOSS_KILL,
  EVT_CATCH,
  EVT_CLANG,
  EVT_DAMAGE,
  EVT_DASH,
  EVT_GAMEOVER,
  EVT_GRAZE,
  EVT_KILL,
  EVT_NOVA,
  EVT_RECALL,
  EVT_SHARD,
  EVT_SHIELD_BREAK,
  EVT_THROW,
  EVT_WAVE,
  FIXED_DT,
  GLAIVE_TUNING,
  MAX_COMBO,
  PALETTE,
  SHIP_TUNING,
  WAVE_DURATION_SEC,
} from './config.js';
import { acquireSlot, createInitialState } from './entities.js';
import { spawnCrucibleTitan, spawnSpecialPickup, updateEnemies, updateWaveDirector } from './patterns.js';

function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

function emitParticles(state, prng, x, y, count, color, speedMin = 70, speedMax = 280, size = 4) {
  for (let i = 0; i < count; i += 1) {
    const p = acquireSlot(state.particles);
    if (!p) break;
    const ang = prng.range(0, Math.PI * 2);
    const spd = prng.range(speedMin, speedMax);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd;
    p.size = prng.range(size * 0.65, size * 1.45);
    p.maxLife = prng.range(0.24, 0.56);
    p.life = p.maxLife;
    p.color = color;
  }
}

function emitShockwave(state, x, y, maxRadius, color, lineWidth = 4, duration = 0.36) {
  const sw = acquireSlot(state.shockwaves);
  if (!sw) return;
  sw.active = true;
  sw.x = x;
  sw.y = y;
  sw.radius = 12;
  sw.maxRadius = maxRadius;
  sw.maxLife = duration;
  sw.life = duration;
  sw.color = color;
  sw.lineWidth = lineWidth;
}

function emitPopup(state, x, y, text, color = '#ffffff', scale = 1) {
  const pop = acquireSlot(state.popups);
  if (!pop) return;
  const cx = ARENA.width * 0.5;
  const minY = state.waveBannerTimer > 0 && Math.abs(x - cx) < 340 ? 248 : ARENA.top + 36;
  const maxY = ARENA.bottom - 30;
  let py = clamp(y, minY, maxY);
  const px = clamp(x, ARENA.left + 98, ARENA.right - 98);
  const stepDir = py < 360 ? 32 : -32;
  for (let pass = 0; pass < 6; pass += 1) {
    let shifted = false;
    for (let i = 0; i < state.popups.length; i += 1) {
      const other = state.popups[i];
      if (!other.active) continue;
      if (Math.abs(other.x - px) < 165 && Math.abs(other.y - py) < 30) {
        py = clamp(py + stepDir, minY, maxY);
        shifted = true;
        break;
      }
    }
    if (!shifted) break;
  }
  pop.active = true;
  pop.x = px;
  pop.y = py;
  pop.vy = -42;
  pop.text = text;
  pop.color = color;
  pop.scale = scale;
  pop.maxLife = 0.72;
  pop.life = 0.72;
}

function spawnShardsForEnemy(state, prng, enemy, count) {
  for (let i = 0; i < count; i += 1) {
    const sh = acquireSlot(state.pickups);
    if (!sh) break;
    const ang = prng.range(0, Math.PI * 2);
    const spd = prng.range(60, 145);
    sh.active = true;
    sh.kind = 'shard';
    sh.x = enemy.x;
    sh.y = enemy.y;
    sh.vx = Math.cos(ang) * spd;
    sh.vy = Math.sin(ang) * spd;
    sh.radius = 12;
    sh.value = 60;
    sh.phase = prng.range(0, Math.PI * 2);
    sh.life = 11.0;
  }
}

export function createWorld(prng) {
  let state = createInitialState();

  function reset() {
    state = createInitialState();
    return state;
  }

  function addScore(points) {
    const gained = Math.round(points * state.combo);
    state.score += gained;
    return gained;
  }

  function refreshCombo(increment = 0) {
    if (increment > 0) {
      state.combo = Math.min(MAX_COMBO, state.combo + increment);
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    }
    state.comboTimer = COMBO_DECAY_SEC;
  }

  function destroyEnemy(enemy, prngRef, viaNova = false, attractOnly = false) {
    enemy.active = false;

    const color =
      enemy.kind === 'titan'
        ? '#ffd147'
        : enemy.kind === 'bastion'
          ? PALETTE.bastion
          : enemy.kind === 'sniper'
            ? PALETTE.sniper
            : enemy.kind === 'charger'
              ? PALETTE.charger
              : enemy.kind === 'orbiter'
                ? PALETTE.orbiter
                : PALETTE.dart;

    emitParticles(state, prngRef, enemy.x, enemy.y, enemy.kind === 'titan' ? 38 : 14, color, 80, enemy.kind === 'titan' ? 430 : 310, enemy.kind === 'titan' ? 6 : 4.5);
    emitParticles(state, prngRef, enemy.x, enemy.y, 6, '#fff3b8', 60, 220, 3);
    emitShockwave(state, enemy.x, enemy.y, enemy.kind === 'titan' ? 240 : 64, color, enemy.kind === 'titan' ? 6 : 3, enemy.kind === 'titan' ? 0.45 : 0.24);

    if (attractOnly) return;

    state.kills += 1;
    const basePoints =
      enemy.kind === 'titan'
        ? 1200
        : enemy.kind === 'bastion'
          ? 300
          : enemy.kind === 'sniper'
            ? 200
            : enemy.kind === 'charger'
              ? 220
              : enemy.kind === 'orbiter'
                ? 160
                : 110;
    const bonus = !viaNova && state.glaive.overcharged ? 1.5 : 1;
    const gained = addScore(basePoints * bonus);
    refreshCombo(enemy.kind === 'titan' ? 2 : 0);

    emitPopup(state, enemy.x, enemy.y - 12, enemy.kind === 'titan' ? `TITAN SHATTERED +${gained}` : `+${gained}`, '#ffe484', enemy.kind === 'titan' ? 1.4 : bonus > 1 ? 1.2 : 1.0);

    const shardCount = enemy.kind === 'titan' ? 8 : enemy.kind === 'bastion' ? 3 : enemy.kind === 'sniper' || enemy.kind === 'charger' ? 2 : 1;
    spawnShardsForEnemy(state, prngRef, enemy, shardCount);
    if (enemy.kind === 'titan') spawnSpecialPickup(state, prngRef, 'crown');
    state.ship.novaCharge = Math.min(100, state.ship.novaCharge + (viaNova ? 2 : 7));
  }

  function hurtShip(culpritX, culpritY, label) {
    const ship = state.ship;
    if (ship.invuln > 0 || ship.dashInvuln > 0 || state.gameOver) return 0;

    if (ship.shield) {
      ship.shield = false;
      ship.invuln = 1.4;
      state.shake = Math.max(state.shake, 11);
      state.hitStop = 0.045;
      emitShockwave(state, ship.x, ship.y, 175, PALETTE.shield, 5, 0.34);
      emitParticles(state, prng, ship.x, ship.y, 22, PALETTE.shield, 120, 360, 4.5);
      emitPopup(state, ship.x, ship.y - 26, 'AEGIS SAVED!', PALETTE.shield, 1.15);
      return EVT_SHIELD_BREAK;
    }

    state.lives = Math.max(0, state.lives - 1);
    state.combo = 1;
    state.comboTimer = 0;
    state.damageFlash = 0.38;
    state.shake = Math.max(state.shake, 16);
    state.hitStop = 0.075;
    ship.invuln = SHIP_TUNING.invulnSec;

    emitParticles(state, prng, ship.x, ship.y, 26, '#ff335f', 100, 380, 5);
    emitShockwave(state, ship.x, ship.y, 130, '#ff335f', 5, 0.36);

    if (state.lives <= 0) {
      state.lives = 0;
      state.gameOver = true;
      state.deathCause = { x: culpritX, y: culpritY, label };
      emitParticles(state, prng, ship.x, ship.y, 38, '#ffae2b', 90, 440, 5.5);
      return EVT_DAMAGE | EVT_GAMEOVER;
    }

    emitPopup(state, ship.x, ship.y - 26, '-1 LIFE', '#ff5277', 1.2);
    return EVT_DAMAGE;
  }

  function step(dt, ctrl = {}, attractOnly = false) {
    if (state.gameOver) return 0;

    let events = 0;
    state.time += dt;

    // Decay transient visual feedback even during micro hit-stop
    state.shake = Math.max(0, state.shake - dt * 38);
    state.damageFlash = Math.max(0, state.damageFlash - dt * 1.4);
    state.novaFlash = Math.max(0, state.novaFlash - dt * 2.2);
    if (state.waveBannerTimer > 0) state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
    state.wallFlash.top = Math.max(0, state.wallFlash.top - dt * 3);
    state.wallFlash.right = Math.max(0, state.wallFlash.right - dt * 3);
    state.wallFlash.bottom = Math.max(0, state.wallFlash.bottom - dt * 3);
    state.wallFlash.left = Math.max(0, state.wallFlash.left - dt * 3);

    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - dt);
      return 0;
    }

    const ship = state.ship;
    const glaive = state.glaive;

    // 1. Ship kinematics & Phase Dash
    if (ship.dashCooldown > 0) ship.dashCooldown = Math.max(0, ship.dashCooldown - dt);
    if (ship.dashTimer > 0) {
      ship.dashTimer = Math.max(0, ship.dashTimer - dt);
      ship.ghosts.push({ x: ship.x, y: ship.y, angle: ship.angle, alpha: 0.72 });
      if (ship.ghosts.length > 8) ship.ghosts.shift();
    } else if (ship.ghosts.length > 0) {
      for (let i = ship.ghosts.length - 1; i >= 0; i -= 1) {
        ship.ghosts[i].alpha -= dt * 3.6;
        if (ship.ghosts[i].alpha <= 0) ship.ghosts.splice(i, 1);
      }
    }

    const mx = clamp(Number(ctrl.moveX) || 0, -1, 1);
    const my = clamp(Number(ctrl.moveY) || 0, -1, 1);

    if (!attractOnly && ctrl.dashPressed && ship.dashCooldown <= 0) {
      const dashAng = mx !== 0 || my !== 0 ? Math.atan2(my, mx) : ship.angle;
      ship.vx = Math.cos(dashAng) * SHIP_TUNING.dashSpeed;
      ship.vy = Math.sin(dashAng) * SHIP_TUNING.dashSpeed;
      ship.dashTimer = SHIP_TUNING.dashDuration;
      ship.dashCooldown = SHIP_TUNING.dashCooldown;
      ship.dashInvuln = SHIP_TUNING.dashDuration + 0.08;
      events |= EVT_DASH;
      emitShockwave(state, ship.x, ship.y, 72, '#4cf6ff', 3, 0.22);
      emitParticles(state, prng, ship.x, ship.y, 12, '#4cf6ff', 70, 220, 3.5);
    } else if (ship.dashTimer <= 0) {
      ship.vx += mx * SHIP_TUNING.accel * dt;
      ship.vy += my * SHIP_TUNING.accel * dt;

      const damping = Math.exp(-SHIP_TUNING.drag * dt);
      ship.vx *= damping;
      ship.vy *= damping;

      const speedCap = SHIP_TUNING.maxSpeed;
      const curSpd = Math.hypot(ship.vx, ship.vy);
      if (curSpd > speedCap) {
        const k = speedCap / curSpd;
        ship.vx *= k;
        ship.vy *= k;
      }
    }

    const speed = Math.hypot(ship.vx, ship.vy);
    ship.thrust = clamp(speed / SHIP_TUNING.maxSpeed, 0, 1.3);

    ship.x = clamp(ship.x + ship.vx * dt, ARENA.left + SHIP_TUNING.radius + 4, ARENA.right - SHIP_TUNING.radius - 4);
    ship.y = clamp(ship.y + ship.vy * dt, ARENA.top + SHIP_TUNING.radius + 4, ARENA.bottom - SHIP_TUNING.radius - 4);

    if (ctrl.hasPointerAim && Number.isFinite(ctrl.aimX) && Number.isFinite(ctrl.aimY)) {
      ship.angle = Math.atan2(ctrl.aimY - ship.y, ctrl.aimX - ship.x);
    } else if (speed > 28) {
      ship.angle = Math.atan2(ship.vy, ship.vx);
    }

    if (ship.invuln > 0) ship.invuln = Math.max(0, ship.invuln - dt);
    if (ship.dashInvuln > 0) ship.dashInvuln = Math.max(0, ship.dashInvuln - dt);
    if (ship.grazeCd > 0) ship.grazeCd = Math.max(0, ship.grazeCd - dt);
    if (ship.catchBoostTimer > 0) ship.catchBoostTimer = Math.max(0, ship.catchBoostTimer - dt);

    // Combo decay
    if (state.combo > 1) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 1;
        state.comboTimer = 0;
      }
    }

    // 2. Solar Nova burst
    if (!attractOnly && ctrl.novaPressed && ship.novaCharge >= 100) {
      ship.novaCharge = 0;
      state.novaFlash = 0.72;
      state.shake = Math.max(state.shake, 15);
      state.hitStop = 0.06;
      events |= EVT_NOVA;
      emitShockwave(state, ship.x, ship.y, 460, '#ffe885', 8, 0.52);
      emitShockwave(state, ship.x, ship.y, 310, '#4cf6ff', 5, 0.42);
      emitParticles(state, prng, ship.x, ship.y, 36, '#ffe26a', 140, 480, 5.5);
      const novaPopY = ship.y < 330 ? Math.max(280, ship.y + 52) : ship.y - 54;
      emitPopup(state, ship.x, novaPopY, 'SOLAR NOVA!', '#ffe87c', 1.45);

      for (let i = 0; i < state.projectiles.length; i += 1) {
        const b = state.projectiles[i];
        if (!b.active) continue;
        if (Math.hypot(b.x - ship.x, b.y - ship.y) <= 460) {
          b.active = false;
          emitParticles(state, prng, b.x, b.y, 5, '#4cf6ff', 40, 140, 3);
        }
      }
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.active) continue;
        if (Math.hypot(e.x - ship.x, e.y - ship.y) <= 390) {
          if (e.kind === 'titan' && e.hp > 3) {
            e.hp -= 3;
            e.hitFlash = 0.22;
            emitParticles(state, prng, e.x, e.y, 16, '#ffd147', 90, 290, 5);
            emitPopup(state, e.x, e.y - 34, 'TITAN HIT!', '#ffd147', 1.15);
          } else {
            destroyEnemy(e, prng, true);
          }
        }
      }
    }

    // 3. Glaive Throw / Recall / Curve Kinematics
    if (ctrl.throwPressed) {
      if (glaive.mode === 'docked') {
        const aimAngle = ctrl.hasPointerAim
          ? Math.atan2(ctrl.aimY - ship.y, ctrl.aimX - ship.x)
          : ship.angle;
        const boost = ship.catchBoostTimer > 0;
        glaive.mode = 'outbound';
        glaive.x = ship.x + Math.cos(aimAngle) * 28;
        glaive.y = ship.y + Math.sin(aimAngle) * 28;
        const launchSpd = GLAIVE_TUNING.launchSpeed * (boost ? 1.16 : 1);
        glaive.vx = Math.cos(aimAngle) * launchSpd + ship.vx * 0.22;
        glaive.vy = Math.sin(aimAngle) * launchSpd + ship.vy * 0.22;
        glaive.outTimer = GLAIVE_TUNING.maxOutSeconds;
        glaive.bounces = 0;
        glaive.hitsThisThrow = 0;
        glaive.overcharged = boost;
        glaive.radius = boost ? GLAIVE_TUNING.overchargeRadius : GLAIVE_TUNING.baseRadius;
        ship.catchBoostTimer = 0;
        events |= EVT_THROW;
        emitShockwave(state, glaive.x, glaive.y, 54, boost ? PALETTE.glaiveOver : PALETTE.glaiveFlame, 3, 0.2);
      } else if (glaive.mode === 'outbound') {
        glaive.mode = 'returning';
        events |= EVT_RECALL;
      }
    }

    glaive.spin += dt * (glaive.mode === 'docked' ? 5.2 : glaive.overcharged ? 26 : 19);

    if (glaive.mode === 'docked') {
      glaive.x = ship.x + Math.cos(ship.angle) * 27;
      glaive.y = ship.y + Math.sin(ship.angle) * 27;
      glaive.radius = ship.catchBoostTimer > 0 ? GLAIVE_TUNING.overchargeRadius : GLAIVE_TUNING.baseRadius;
      glaive.overcharged = ship.catchBoostTimer > 0;
      if (glaive.trail.length > 0) glaive.trail.length = 0;
    } else {
      glaive.trail.push({ x: glaive.x, y: glaive.y });
      if (glaive.trail.length > 14) glaive.trail.shift();

      if (glaive.mode === 'outbound') {
        glaive.outTimer -= dt;
        const slowFactor = Math.exp(-1.15 * dt);
        glaive.vx *= slowFactor;
        glaive.vy *= slowFactor;
        glaive.x += glaive.vx * dt;
        glaive.y += glaive.vy * dt;

        // Arena wall bounce boost
        let bouncedWall = false;
        if (glaive.x - glaive.radius < ARENA.left) {
          glaive.x = ARENA.left + glaive.radius;
          glaive.vx = Math.abs(glaive.vx) * 1.04;
          state.wallFlash.left = 1;
          bouncedWall = true;
        } else if (glaive.x + glaive.radius > ARENA.right) {
          glaive.x = ARENA.right - glaive.radius;
          glaive.vx = -Math.abs(glaive.vx) * 1.04;
          state.wallFlash.right = 1;
          bouncedWall = true;
        }
        if (glaive.y - glaive.radius < ARENA.top) {
          glaive.y = ARENA.top + glaive.radius;
          glaive.vy = Math.abs(glaive.vy) * 1.04;
          state.wallFlash.top = 1;
          bouncedWall = true;
        } else if (glaive.y + glaive.radius > ARENA.bottom) {
          glaive.y = ARENA.bottom - glaive.radius;
          glaive.vy = -Math.abs(glaive.vy) * 1.04;
          state.wallFlash.bottom = 1;
          bouncedWall = true;
        }

        if (bouncedWall) {
          glaive.bounces += 1;
          if (!glaive.overcharged) {
            glaive.overcharged = true;
            glaive.radius = GLAIVE_TUNING.overchargeRadius;
            if (!attractOnly) emitPopup(state, glaive.x, glaive.y - 18, 'BANK BOOST!', PALETTE.glaiveOver, 1.05);
          } else if (glaive.bounces === 2 && !attractOnly) {
            emitPopup(state, glaive.x, glaive.y - 18, 'HYPER BANK ×2!', '#ffe484', 1.15);
          }
          emitParticles(state, prng, glaive.x, glaive.y, 9, PALETTE.brass, 70, 220, 3.5);
          events |= EVT_BOUNCE;
          if (glaive.bounces >= GLAIVE_TUNING.maxBounces) {
            glaive.mode = 'returning';
          }
        }

        if (glaive.outTimer <= 0) {
          glaive.mode = 'returning';
        }
      } else if (glaive.mode === 'returning') {
        const dx = ship.x - glaive.x;
        const dy = ship.y - glaive.y;
        const dist = Math.hypot(dx, dy) || 1;
        const targetSpeed = clamp(
          GLAIVE_TUNING.minReturnSpeed + dist * 0.9,
          GLAIVE_TUNING.minReturnSpeed,
          GLAIVE_TUNING.maxReturnSpeed,
        );
        // Tether curve: perpendicular steering from ship movement
        const nx = dx / dist;
        const ny = dy / dist;
        const px = -ny;
        const py = nx;
        const lateralCurve = (ship.vx * px + ship.vy * py) * GLAIVE_TUNING.curveSteerStrength;
        const desiredVx = nx * targetSpeed + px * lateralCurve * 0.45;
        const desiredVy = ny * targetSpeed + py * lateralCurve * 0.45;

        glaive.vx += (desiredVx - glaive.vx) * Math.min(1, dt * 11.5);
        glaive.vy += (desiredVy - glaive.vy) * Math.min(1, dt * 11.5);
        glaive.x = clamp(glaive.x + glaive.vx * dt, ARENA.left + 8, ARENA.right - 8);
        glaive.y = clamp(glaive.y + glaive.vy * dt, ARENA.top + 8, ARENA.bottom - 8);

        if (Math.hypot(ship.x - glaive.x, ship.y - glaive.y) <= GLAIVE_TUNING.catchDistance) {
          glaive.mode = 'docked';
          const perfect =
            !attractOnly && (speed > 105 || glaive.hitsThisThrow >= 2 || glaive.bounces >= 1);
          if (perfect) {
            state.perfectCatches += 1;
            ship.catchBoostTimer = 1.65;
            refreshCombo(1);
            events |= EVT_CATCH;
            emitShockwave(state, ship.x, ship.y, 76, '#ffe570', 3.5, 0.25);
            emitPopup(state, ship.x, ship.y - 30, `CATCH ×${state.combo}`, '#78f9ff', 1.1);
          }
          glaive.bounces = 0;
          glaive.hitsThisThrow = 0;
        }
      }
    }

    // 4. Wave progression & Crucible Titan Boss on every 3rd wave
    if (!attractOnly) {
      state.waveElapsed += dt;
      if (state.waveElapsed >= state.waveDuration) {
        state.waveElapsed -= state.waveDuration;
        state.wave += 1;
        state.waveBannerTimer = 2.8;
        const waveBonus = state.wave * 250;
        state.score += waveBonus;
        events |= EVT_WAVE;
        emitShockwave(state, ship.x, ship.y, 260, PALETTE.brass, 4.5, 0.48);
        spawnSpecialPickup(state, prng, state.ship.shield ? 'crown' : 'shield');
        if (state.wave % 3 === 0) {
          spawnCrucibleTitan(state, prng);
        }
      }
    }

    // 5. Spawn & update enemies, projectiles, pickups
    updateWaveDirector(state, dt, prng, attractOnly);
    updateEnemies(state, dt, prng);

    // 6. Glaive vs Enemy & Projectile collisions
    if (glaive.mode !== 'docked') {
      for (let i = 0; i < state.projectiles.length; i += 1) {
        const b = state.projectiles[i];
        if (!b.active) continue;
        if (Math.hypot(b.x - glaive.x, b.y - glaive.y) <= glaive.radius + b.radius + 4) {
          b.active = false;
          emitParticles(state, prng, b.x, b.y, 6, '#ffe885', 50, 170, 3);
        }
      }

      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.active || e.hitFlash > 0) continue;
        const d = Math.hypot(e.x - glaive.x, e.y - glaive.y);
        if (d > glaive.radius + e.radius) continue;

        // Bastion frontal shield check unless glaive is overcharged
        if (e.kind === 'bastion' && !glaive.overcharged) {
          const hitAngle = Math.atan2(glaive.y - e.y, glaive.x - e.x);
          let angleDiff = hitAngle - e.shieldAngle;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          if (Math.abs(angleDiff) < 1.15) {
            e.hitFlash = 0.14;
            glaive.vx *= -0.75;
            glaive.vy *= -0.75;
            glaive.mode = 'returning';
            events |= EVT_CLANG;
            emitParticles(state, prng, glaive.x, glaive.y, 8, PALETTE.brass, 90, 240, 3.5);
            emitPopup(state, e.x, e.y - 26, 'SHIELDED! BANK SHOT', '#ffbb66', 0.9);
            continue;
          }
        }

        e.hp -= glaive.overcharged ? 2 : 1;
        e.hitFlash = e.kind === 'titan' ? 0.42 : 0.16;
        glaive.hitsThisThrow += 1;
        if (e.hp <= 0) {
          const isTitan = e.kind === 'titan';
          destroyEnemy(e, prng, false, attractOnly);
          events |= isTitan ? EVT_KILL | EVT_BOSS_KILL : EVT_KILL;
          state.shake = Math.max(state.shake, isTitan ? 14 : 5.5);
          state.hitStop = Math.max(state.hitStop, isTitan ? 0.055 : 0.018);
          if (!attractOnly && glaive.hitsThisThrow === 2) {
            state.ship.novaCharge = Math.min(100, state.ship.novaCharge + 6);
            emitPopup(state, glaive.x, glaive.y - 34, 'DOUBLE SLICE!', '#7cf6ff', 1.12);
          } else if (!attractOnly && glaive.hitsThisThrow >= 3) {
            state.ship.novaCharge = Math.min(100, state.ship.novaCharge + 10);
            emitPopup(state, glaive.x, glaive.y - 38, 'TRIPLE SLICE!', '#ffe588', 1.24);
          }
        } else {
          emitParticles(state, prng, e.x, e.y, 9, PALETTE.brass, 70, 210, 4);
          events |= EVT_CLANG;
        }
      }
    }

    // 7. Projectiles update + Graze + Ship damage
    for (let i = 0; i < state.projectiles.length; i += 1) {
      const b = state.projectiles[i];
      if (!b.active) continue;
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.grazeLock > 0) b.grazeLock = Math.max(0, b.grazeLock - dt);

      if (
        b.life <= 0 ||
        b.x < ARENA.left - 16 ||
        b.x > ARENA.right + 16 ||
        b.y < ARENA.top - 16 ||
        b.y > ARENA.bottom + 16
      ) {
        b.active = false;
        continue;
      }

      if (!attractOnly) {
        const d = Math.hypot(b.x - ship.x, b.y - ship.y);
        if (d <= SHIP_TUNING.radius + b.radius - 3) {
          b.active = false;
          events |= hurtShip(b.x, b.y, 'SNIPER LANCE');
          if (state.gameOver) return events;
        } else if (d <= SHIP_TUNING.grazeRadius && b.grazeLock <= 0 && ship.grazeCd <= 0) {
          b.grazeLock = 0.45;
          ship.grazeCd = SHIP_TUNING.grazeCooldown;
          state.grazes += 1;
          ship.novaCharge = Math.min(100, ship.novaCharge + 9);
          const gz = addScore(35);
          refreshCombo(0);
          events |= EVT_GRAZE;
          emitParticles(state, prng, (ship.x + b.x) * 0.5, (ship.y + b.y) * 0.5, 5, '#4ef8ff', 60, 170, 3);
          emitPopup(state, ship.x, ship.y - 24, `GRAZE +${gz}`, '#6df8ff', 0.9);
        }
      }
    }

    // 8. Enemy vs Ship collisions & Graze
    if (!attractOnly) {
      for (let i = 0; i < state.enemies.length; i += 1) {
        const e = state.enemies[i];
        if (!e.active) continue;
        const d = Math.hypot(e.x - ship.x, e.y - ship.y);
        if (d <= SHIP_TUNING.radius + e.radius - 4) {
          events |= hurtShip(e.x, e.y, e.kind.toUpperCase());
          e.active = false;
          emitParticles(state, prng, e.x, e.y, 12, '#ff4d6d', 70, 260, 4);
          if (state.gameOver) return events;
        } else if (d <= SHIP_TUNING.grazeRadius + e.radius * 0.5 && e.grazeLock <= 0 && ship.grazeCd <= 0) {
          e.grazeLock = 0.5;
          ship.grazeCd = SHIP_TUNING.grazeCooldown;
          state.grazes += 1;
          ship.novaCharge = Math.min(100, ship.novaCharge + 7);
          const gz = addScore(25);
          refreshCombo(0);
          events |= EVT_GRAZE;
          emitPopup(state, ship.x, ship.y - 24, `GRAZE +${gz}`, '#6df8ff', 0.85);
        }
      }
    }

    // 9. Pickups attraction & collection
    for (let i = 0; i < state.pickups.length; i += 1) {
      const pu = state.pickups[i];
      if (!pu.active) continue;
      pu.life -= dt;
      pu.phase += dt * 4.2;
      if (pu.life <= 0) {
        pu.active = false;
        continue;
      }
      pu.vx *= Math.exp(-3.2 * dt);
      pu.vy *= Math.exp(-3.2 * dt);

      const dx = ship.x - pu.x;
      const dy = ship.y - pu.y;
      const d = Math.hypot(dx, dy) || 1;
      const pullDist = pu.kind === 'shard' ? 165 : 110;
      if (d < pullDist) {
        const pull = (1 - d / pullDist) * 520;
        pu.vx += (dx / d) * pull * dt;
        pu.vy += (dy / d) * pull * dt;
      }

      pu.x = clamp(pu.x + pu.vx * dt, ARENA.left + 18, ARENA.right - 18);
      pu.y = clamp(pu.y + pu.vy * dt, ARENA.top + 18, ARENA.bottom - 18);

      if (!attractOnly && Math.hypot(ship.x - pu.x, ship.y - pu.y) <= SHIP_TUNING.radius + pu.radius + 4) {
        pu.active = false;
        events |= EVT_SHARD;
        if (pu.kind === 'shield') {
          ship.shield = true;
          const pts = addScore(150);
          emitShockwave(state, ship.x, ship.y, 90, PALETTE.shield, 3.5, 0.28);
          emitPopup(state, pu.x, pu.y - 16, `AEGIS +${pts}`, PALETTE.shield, 1.1);
        } else if (pu.kind === 'crown') {
          const pts = addScore(pu.value);
          refreshCombo(1);
          ship.novaCharge = Math.min(100, ship.novaCharge + 22);
          emitParticles(state, prng, pu.x, pu.y, 16, PALETTE.crown, 80, 260, 4);
          emitPopup(state, pu.x, pu.y - 16, `RELIC +${pts}`, PALETTE.crown, 1.2);
        } else {
          const pts = addScore(pu.value);
          refreshCombo(0);
          ship.novaCharge = Math.min(100, ship.novaCharge + 5);
          emitParticles(state, prng, pu.x, pu.y, 7, PALETTE.shard, 60, 180, 3);
          emitPopup(state, pu.x, pu.y - 12, `+${pts}`, PALETTE.shard, 0.92);
        }
      }
    }

    // 10. Visual pools (particles, shockwaves, popups)
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.8 * dt);
      p.vy *= Math.exp(-3.8 * dt);
    }

    for (let i = 0; i < state.shockwaves.length; i += 1) {
      const sw = state.shockwaves[i];
      if (!sw.active) continue;
      sw.life -= dt;
      if (sw.life <= 0) {
        sw.active = false;
        continue;
      }
      const progress = 1 - sw.life / sw.maxLife;
      sw.radius = 12 + (sw.maxRadius - 12) * (1 - Math.pow(1 - progress, 2));
    }

    for (let i = 0; i < state.popups.length; i += 1) {
      const pop = state.popups[i];
      if (!pop.active) continue;
      pop.life -= dt;
      if (pop.life <= 0) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= Math.exp(-2.4 * dt);
      const minPopupY =
        state.waveBannerTimer > 0 && Math.abs(pop.x - ARENA.width * 0.5) < 360
          ? 252
          : state.wave >= 3 && Math.abs(pop.x - ARENA.width * 0.5) < 250
            ? 158
            : ARENA.top + 28;
      if (pop.y < minPopupY) {
        pop.y = minPopupY;
      }
    }

    return events;
  }

  function stepSeconds(seconds, ctrlOrFn = {}, attractOnly = false) {
    const ticks = Math.max(0, Math.round(seconds / FIXED_DT));
    let mask = 0;
    for (let i = 0; i < ticks; i += 1) {
      const ctrl = typeof ctrlOrFn === 'function' ? ctrlOrFn(state, i) : ctrlOrFn;
      mask |= step(FIXED_DT, ctrl, attractOnly);
      if (state.gameOver) break;
    }
    return mask;
  }

  return {
    get state() {
      return state;
    },
    reset,
    step,
    stepSeconds,
  };
}
