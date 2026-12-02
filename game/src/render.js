// Layered Canvas 2D renderer for Solar Glaive: celestial astrolabe arena,
// high-contrast sprites, tether arc, telegraphs, top HUD bar, and crisp overlays.

import { ARENA, PALETTE, getWaveTitle } from './config.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawBackdrop(ctx, state) {
  const w = ARENA.width;
  const h = ARENA.height;
  const cx = (ARENA.left + ARENA.right) * 0.5;
  const cy = (ARENA.top + ARENA.bottom) * 0.5;

  const sky = ctx.createRadialGradient(cx, cy, 40, cx, cy, 780);
  sky.addColorStop(0, '#1f2b5c');
  sky.addColorStop(0.38, '#131d44');
  sky.addColorStop(0.74, '#090f26');
  sky.addColorStop(1, PALETTE.skyDeep);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm solar foundry nebula bloom & cyan outer rim haze
  const solarHaze = ctx.createRadialGradient(cx, cy, 10, cx, cy, 340);
  solarHaze.addColorStop(0, 'rgba(255, 180, 62, 0.14)');
  solarHaze.addColorStop(0.6, 'rgba(62, 224, 255, 0.05)');
  solarHaze.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = solarHaze;
  ctx.fillRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);

  // Subtle celestial astrolabe rings & radial spokes
  ctx.save();
  ctx.translate(cx, cy);

  ctx.strokeStyle = 'rgba(130, 175, 245, 0.10)';
  ctx.lineWidth = 1;
  for (let s = 0; s < 12; s += 1) {
    const a = (s / 12) * Math.PI * 2 + state.time * 0.02;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 145, Math.sin(a) * 145);
    ctx.lineTo(Math.cos(a) * 520, Math.sin(a) * 520);
    ctx.stroke();
  }

  const radii = [145, 265, 385, 510];
  for (let i = 0; i < radii.length; i += 1) {
    const r = radii[i];
    const rot = state.time * (i % 2 === 0 ? 0.08 : -0.06);
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = i === 1 ? 'rgba(235, 185, 82, 0.22)' : 'rgba(135, 175, 245, 0.14)';
    ctx.lineWidth = i === 1 ? 1.8 : 1.2;
    ctx.setLineDash(i % 2 === 0 ? [12, 16] : [4, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Degree tick marks on outer ring
    if (i === 1 || i === 2) {
      const ticks = i === 1 ? 16 : 24;
      for (let t = 0; t < ticks; t += 1) {
        const a = (t / ticks) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
        ctx.lineTo(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Celestial Foundry core sun-gear watermark
  ctx.save();
  ctx.rotate(-state.time * 0.05);
  ctx.strokeStyle = 'rgba(230, 180, 76, 0.11)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.stroke();
  for (let g = 0; g < 8; g += 1) {
    const ga = (g / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ga) * 58, Math.sin(ga) * 58);
    ctx.lineTo(Math.cos(ga) * 96, Math.sin(ga) * 96);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle ambient star motes
  for (let i = 0; i < 44; i += 1) {
    const angle = i * 2.39996 + state.time * 0.015;
    const dist = 70 + ((i * 83) % 520);
    const sx = Math.cos(angle) * dist;
    const sy = Math.sin(angle) * dist * 0.62;
    const twinkle = 0.25 + 0.45 * Math.sin(state.time * 2.1 + i * 1.7);
    ctx.fillStyle = `rgba(255, 224, 150, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3) + 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Arena reflector boundary
  const l = ARENA.left;
  const r = ARENA.right;
  const t = ARENA.top;
  const b = ARENA.bottom;

  ctx.save();
  ctx.strokeStyle = 'rgba(230, 180, 76, 0.48)';
  ctx.lineWidth = 2.8;
  drawRoundedRect(ctx, l, t, r - l, b - t, 18);
  ctx.stroke();

  // Highlight flashed walls on glaive bank bounce
  const walls = [
    { val: state.wallFlash.top, x1: l + 24, y1: t, x2: r - 24, y2: t },
    { val: state.wallFlash.right, x1: r, y1: t + 24, x2: r, y2: b - 24 },
    { val: state.wallFlash.bottom, x1: l + 24, y1: b, x2: r - 24, y2: b },
    { val: state.wallFlash.left, x1: l, y1: t + 24, x2: l, y2: b - 24 },
  ];
  for (let i = 0; i < walls.length; i += 1) {
    const wall = walls[i];
    if (wall.val <= 0) continue;
    ctx.strokeStyle = `rgba(255, 214, 102, ${Math.min(1, wall.val).toFixed(2)})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wall.x1, wall.y1);
    ctx.lineTo(wall.x2, wall.y2);
    ctx.stroke();
  }

  // Corner Forge Pylons
  const corners = [
    [l, t],
    [r, t],
    [r, b],
    [l, b],
  ];
  for (let i = 0; i < corners.length; i += 1) {
    const [px, py] = corners[i];
    ctx.fillStyle = 'rgba(255, 200, 82, 0.24)';
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#070b18';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawTelegraphs(ctx, state) {
  // Orbiter plasma bridges
  const orbiterMap = new Map();
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.active || e.kind !== 'orbiter' || !e.pairId) continue;
    const prev = orbiterMap.get(e.pairId);
    if (!prev) {
      orbiterMap.set(e.pairId, e);
    } else {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 72, 176, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Sniper lock-on sightlines & Charger dash corridors
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.active) continue;

    if (e.kind === 'sniper' && e.state === 'aiming') {
      const urgency = 1 - Math.min(1, e.timer / 1.08);
      const pulse = 0.45 + 0.55 * Math.sin(state.time * 26);
      ctx.save();
      ctx.strokeStyle = urgency > 0.72 ? `rgba(255, 72, 120, ${(0.55 + 0.4 * pulse).toFixed(2)})` : 'rgba(217, 75, 255, 0.52)';
      ctx.lineWidth = urgency > 0.72 ? 3 : 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      const ex = e.x + Math.cos(e.angle) * 900;
      const ey = e.y + Math.sin(e.angle) * 900;
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();
    } else if (e.kind === 'charger' && e.state === 'telegraph') {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.angle);
      const grad = ctx.createLinearGradient(0, 0, 360, 0);
      grad.addColorStop(0, 'rgba(255, 102, 26, 0.36)');
      grad.addColorStop(1, 'rgba(255, 102, 26, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, -18, 360, 36);

      ctx.strokeStyle = '#ff8743';
      ctx.lineWidth = 2.5;
      for (let c = 1; c <= 3; c += 1) {
        const cx = c * 52 + ((state.time * 120) % 52);
        ctx.beginPath();
        ctx.moveTo(cx - 10, -10);
        ctx.lineTo(cx + 4, 0);
        ctx.lineTo(cx - 10, 10);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawPickups(ctx, state) {
  for (let i = 0; i < state.pickups.length; i += 1) {
    const pu = state.pickups[i];
    if (!pu.active) continue;
    const bob = Math.sin(pu.phase) * 2.5;
    ctx.save();
    ctx.translate(pu.x, pu.y + bob);

    if (pu.kind === 'shard') {
      ctx.rotate(pu.phase * 0.45);
      ctx.fillStyle = PALETTE.shard;
      ctx.strokeStyle = '#062621';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#eafffa';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (pu.kind === 'crown') {
      ctx.fillStyle = 'rgba(255, 217, 74, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.crown;
      ctx.strokeStyle = '#332004';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-13, 9);
      ctx.lineTo(-15, -7);
      ctx.lineTo(-6, 1);
      ctx.lineTo(0, -12);
      ctx.lineTo(6, 1);
      ctx.lineTo(15, -7);
      ctx.lineTo(13, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pu.kind === 'shield') {
      ctx.fillStyle = 'rgba(76, 227, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = PALETTE.shield;
      ctx.fillStyle = '#d4faff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
        const px = Math.cos(a) * 14;
        const py = Math.sin(a) * 14;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = PALETTE.shield;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawEnemies(ctx, state) {
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (!e.active) continue;

    ctx.save();
    ctx.translate(e.x, e.y);

    const flash = e.hitFlash > 0;
    const strokeCol = '#090714';

    if (e.kind === 'dart') {
      ctx.rotate(e.angle);
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.dart;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-9, 14);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-9, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd67a';
      ctx.beginPath();
      ctx.arc(3, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'orbiter') {
      ctx.rotate(e.phase);
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.orbiter;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd1f2';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'sniper') {
      ctx.rotate(e.angle);
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.sniper;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-14, 17);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = e.state === 'aiming' ? '#ff3b6b' : '#ffe3ff';
      ctx.beginPath();
      ctx.arc(4, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'charger') {
      ctx.rotate(e.angle);
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.charger;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(4, 19);
      ctx.lineTo(-18, 12);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-18, -12);
      ctx.lineTo(4, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff0a8';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(0, -7);
      ctx.closePath();
      ctx.fill();
    } else if (e.kind === 'bastion') {
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.bastion;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2;
        const px = Math.cos(a) * e.radius;
        const py = Math.sin(a) * e.radius;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Core HP pips
      ctx.fillStyle = '#ffe59c';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      // Directional brass-crimson shield arc on front
      ctx.rotate(e.shieldAngle);
      ctx.strokeStyle = '#ffdf78';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 6, -1.1, 1.1);
      ctx.stroke();
    } else if (e.kind === 'titan') {
      // Telegraph 8 radial volley spokes before firing
      if (e.state === 'telegraph') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 139, 43, 0.52)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 8]);
        for (let s = 0; s < 8; s += 1) {
          const a = e.angle + (s / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
          ctx.lineTo(Math.cos(a) * 190, Math.sin(a) * 190);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Outer crimson-obsidian hull
      ctx.rotate(e.angle);
      ctx.fillStyle = flash ? '#ffffff' : '#c82d4a';
      ctx.strokeStyle = '#050712';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2;
        const rad = k % 2 === 0 ? e.radius : e.radius * 0.84;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rotating counter-armored brass petals
      ctx.save();
      ctx.rotate(e.shieldAngle - e.angle);
      ctx.strokeStyle = '#ffd159';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let a = 0; a < 4; a += 1) {
        const start = (a / 4) * Math.PI * 2 - 0.35;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 7, start, start + 0.7);
        ctx.stroke();
      }
      ctx.restore();

      // Glowing reactor core
      const coreGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
      coreGlow.addColorStop(0, '#fff9d6');
      coreGlow.addColorStop(0.55, '#ff9a2e');
      coreGlow.addColorStop(1, 'rgba(255, 70, 50, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe588';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawProjectiles(ctx, state) {
  for (let i = 0; i < state.projectiles.length; i += 1) {
    const b = state.projectiles[i];
    if (!b.active) continue;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = 'rgba(255, 66, 142, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, b.radius + 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = b.color;
    ctx.strokeStyle = '#fff4fa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawTetherAndGlaive(ctx, state) {
  const ship = state.ship;
  const g = state.glaive;

  // Tether arc when glaive is airborne
  if (g.mode !== 'docked') {
    const mx = (ship.x + g.x) * 0.5 - (g.vy - ship.vy) * 0.04;
    const my = (ship.y + g.y) * 0.5 + (g.vx - ship.vx) * 0.04;

    ctx.save();
    ctx.strokeStyle = g.overcharged ? 'rgba(255, 92, 232, 0.55)' : 'rgba(255, 200, 74, 0.55)';
    ctx.lineWidth = g.overcharged ? 5 : 3.5;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.quadraticCurveTo(mx, my, g.x, g.y);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.quadraticCurveTo(mx, my, g.x, g.y);
    ctx.stroke();
    ctx.restore();
  }

  // Trail
  for (let i = 0; i < g.trail.length; i += 1) {
    const pt = g.trail[i];
    const ratio = (i + 1) / g.trail.length;
    ctx.fillStyle = g.overcharged
      ? `rgba(255, 82, 229, ${(ratio * 0.36).toFixed(2)})`
      : `rgba(255, 174, 43, ${(ratio * 0.32).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, g.radius * ratio * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glaive chakram blades
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.spin);

  const outerGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, g.radius * 1.45);
  outerGlow.addColorStop(0, 'rgba(255, 250, 210, 0.72)');
  outerGlow.addColorStop(0.55, g.overcharged ? 'rgba(255, 82, 229, 0.45)' : 'rgba(255, 168, 42, 0.40)');
  outerGlow.addColorStop(1, 'rgba(255, 168, 42, 0)');
  ctx.fillStyle = outerGlow;
  ctx.beginPath();
  ctx.arc(0, 0, g.radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = g.overcharged ? PALETTE.glaiveOver : PALETTE.glaiveFlame;
  ctx.strokeStyle = '#140c02';
  ctx.lineWidth = 2.5;
  for (let b = 0; b < 4; b += 1) {
    ctx.save();
    ctx.rotate((b * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(g.radius * 0.75, -g.radius * 0.55, g.radius, 0);
    ctx.quadraticCurveTo(g.radius * 0.55, g.radius * 0.25, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = PALETTE.glaiveCore;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, g.radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, state) {
  const ship = state.ship;
  if (state.gameOver) return;

  // Phase Dash ghost afterimages
  for (let i = 0; i < ship.ghosts.length; i += 1) {
    const gh = ship.ghosts[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, gh.alpha * 0.55);
    ctx.translate(gh.x, gh.y);
    ctx.rotate(gh.angle);
    ctx.fillStyle = '#3ef5ff';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-10, 15);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-10, -15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (ship.invuln > 0 && ship.dashTimer <= 0 && Math.floor(state.time * 16) % 2 === 1) return;

  ctx.save();
  ctx.translate(ship.x, ship.y);

  // Aegis shield bubble
  if (ship.shield) {
    ctx.strokeStyle = PALETTE.shield;
    ctx.fillStyle = 'rgba(76, 227, 255, 0.14)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Catch boost / Nova ready aura
  if (ship.catchBoostTimer > 0 || ship.novaCharge >= 100) {
    ctx.strokeStyle = ship.novaCharge >= 100 ? 'rgba(255, 226, 98, 0.68)' : 'rgba(120, 249, 255, 0.62)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 29, state.time * 2.5, state.time * 2.5 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.rotate(ship.angle);

  // Twin plasma thrusters
  const flameLen = 12 + ship.thrust * 18 + Math.sin(state.time * 40) * 3;
  ctx.fillStyle = '#3ef5ff';
  ctx.beginPath();
  ctx.moveTo(-14, -7);
  ctx.lineTo(-14 - flameLen, -4);
  ctx.lineTo(-14, -1);
  ctx.moveTo(-14, 1);
  ctx.lineTo(-14 - flameLen, 4);
  ctx.lineTo(-14, 7);
  ctx.fill();

  // Sun-Craft hull
  ctx.fillStyle = PALETTE.shipCore;
  ctx.strokeStyle = '#040814';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(23, 0);
  ctx.lineTo(-10, 16);
  ctx.lineTo(-17, 10);
  ctx.lineTo(-11, 0);
  ctx.lineTo(-17, -10);
  ctx.lineTo(-10, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wing trim & gold cockpit
  ctx.fillStyle = PALETTE.shipTrim;
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-7, 10);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-7, -10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(4, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawEffects(ctx, state) {
  for (let i = 0; i < state.shockwaves.length; i += 1) {
    const sw = state.shockwaves[i];
    if (!sw.active) continue;
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = sw.lineWidth * (0.4 + alpha * 0.6);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < state.particles.length; i += 1) {
    const p = state.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < state.popups.length; i += 1) {
    const pop = state.popups[i];
    if (!pop.active) continue;
    const alpha = Math.min(1, (pop.life / pop.maxLife) * 2.1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${Math.round(16 * pop.scale)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#050814';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  if (state.deathCause) {
    const cx = ARENA.width * 0.5;
    const cy = (ARENA.top + ARENA.bottom) * 0.5;
    const insideModal =
      Math.abs(state.ship.x - cx) < 305 && Math.abs(state.ship.y - cy) < 200;
    if (!insideModal) {
      ctx.save();
      ctx.strokeStyle = '#ff335f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(state.ship.x, state.ship.y, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff8aa3';
      ctx.fillText(`FATAL HIT: ${state.deathCause.label}`, state.ship.x, state.ship.y + 52);
      ctx.restore();
    }
  }
}

function drawHeartIcon(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-13, 0, -13, -11, -5, -11);
  ctx.bezierCurveTo(-1, -11, 0, -7, 0, -5);
  ctx.bezierCurveTo(0, -7, 1, -11, 5, -11);
  ctx.bezierCurveTo(13, -11, 13, 0, 0, 9);
  ctx.closePath();

  if (filled) {
    ctx.fillStyle = '#ff3b6b';
    ctx.strokeStyle = '#ffd5e0';
    ctx.lineWidth = 1.8;
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = 'rgba(255, 100, 130, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, state, meta) {
  const w = ARENA.width;
  const h = ARENA.hudHeight;

  ctx.save();
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(w, h);
  ctx.stroke();

  // Top-Left: Score, Best, Combo badge
  ctx.textAlign = 'left';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText('SCORE', 38, 25);
  ctx.fillText('BEST', 206, 25);

  ctx.font = '800 32px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillStyle = PALETTE.textMain;
  ctx.fillText(String(state.score).padStart(6, '0'), 38, 60);

  ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillStyle = '#ffd87a';
  ctx.fillText(String(Math.max(meta.best, state.score)).padStart(6, '0'), 206, 58);

  // Combo Multiplier pill
  const comboActive = state.combo > 1;
  ctx.fillStyle = comboActive ? 'rgba(255, 190, 64, 0.20)' : 'rgba(130, 155, 210, 0.12)';
  ctx.strokeStyle = comboActive ? '#ffca57' : 'rgba(150, 175, 225, 0.35)';
  ctx.lineWidth = 1.8;
  drawRoundedRect(ctx, 336, 18, 108, 52, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = comboActive ? '#ffe48c' : '#8da3ca';
  ctx.fillText(`×${state.combo}`, 390, 46);
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillText('COMBO', 390, 62);

  // Top-Center: Wave badge + Solar Nova charge
  const cx = w * 0.5;
  ctx.textAlign = 'center';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`WAVE ${String(state.wave).padStart(2, '0')}  —  ${getWaveTitle(state.wave)}`, cx, 32);

  // Wave progress bar
  const waveProg = Math.min(1, state.waveElapsed / state.waveDuration);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  drawRoundedRect(ctx, cx - 150, 42, 300, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#3ef5ff';
  drawRoundedRect(ctx, cx - 150, 42, Math.max(8, 300 * waveProg), 8, 4);
  ctx.fill();

  // Solar Nova charge bar
  const novaPct = Math.round(state.ship.novaCharge);
  const novaReady = !state.gameOver && novaPct >= 100;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  drawRoundedRect(ctx, cx - 150, 58, 300, 14, 7);
  ctx.fill();
  ctx.fillStyle = state.gameOver ? '#554155' : novaReady ? '#ffe259' : '#ff9830';
  drawRoundedRect(ctx, cx - 150, 58, Math.max(10, 300 * (novaPct / 100)), 14, 7);
  ctx.fill();

  ctx.font = '800 10px system-ui, sans-serif';
  ctx.fillStyle = novaReady ? '#090b16' : '#f4f7ff';
  ctx.fillText(
    state.gameOver
      ? 'HULL OFFLINE'
      : novaReady
        ? 'SOLAR NOVA READY [E / RIGHT-CLICK]'
        : `SOLAR NOVA ${novaPct}%`,
    cx,
    69,
  );

  // Top-Right Corner: Lives (Hearts + count) & Credits
  ctx.textAlign = 'right';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(`LIVES  ${state.lives}/3`, w - 38, 25);

  for (let i = 0; i < 3; i += 1) {
    drawHeartIcon(ctx, w - 108 + i * 30, 48, i < state.lives);
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.strokeStyle = 'rgba(230, 180, 76, 0.4)';
  ctx.lineWidth = 1.4;
  drawRoundedRect(ctx, w - 266, 12, 126, 44, 9);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('CREDITS', w - 203, 26);
  ctx.font = '800 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('01', w - 203, 47);

  // Interactive HUD buttons: Pause [P] & SFX Mute [M]
  const isPaused = meta.screen === 'paused';
  ctx.fillStyle = isPaused ? 'rgba(255, 207, 86, 0.24)' : 'rgba(130, 155, 210, 0.14)';
  ctx.strokeStyle = isPaused ? '#ffcf56' : 'rgba(150, 175, 225, 0.35)';
  ctx.lineWidth = 1.2;
  drawRoundedRect(ctx, w - 266, 61, 61, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = meta.muted ? 'rgba(255, 92, 130, 0.22)' : 'rgba(62, 245, 255, 0.14)';
  ctx.strokeStyle = meta.muted ? '#ff6f96' : 'rgba(62, 245, 255, 0.38)';
  drawRoundedRect(ctx, w - 201, 61, 61, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 9px system-ui, sans-serif';
  ctx.fillStyle = isPaused ? '#ffe588' : '#b7caf0';
  ctx.fillText(isPaused ? 'GO [P]' : 'PAUSE [P]', w - 235.5, 75);
  ctx.fillStyle = meta.muted ? '#ff9eb8' : '#8ef6ff';
  ctx.fillText(meta.muted ? 'MUTED' : 'SFX [M]', w - 170.5, 75);

  // Phase Dash meter pill (balances HUD symmetrically right of Solar Nova)
  const dashPct = Math.max(0, Math.min(1, 1 - state.ship.dashCooldown / 1.35));
  const dashReady = dashPct >= 0.99;
  ctx.fillStyle = dashReady ? 'rgba(62, 245, 255, 0.16)' : 'rgba(130, 155, 210, 0.10)';
  ctx.strokeStyle = dashReady ? '#3ef5ff' : 'rgba(150, 175, 225, 0.30)';
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, 816, 18, 178, 52, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillStyle = dashReady ? '#88fbff' : '#96acd1';
  ctx.fillText(dashReady ? 'DASH READY [SHIFT]' : 'RECHARGING', 905, 41);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  drawRoundedRect(ctx, 834, 51, 142, 8, 4);
  ctx.fill();
  ctx.fillStyle = dashReady ? '#3ef5ff' : '#5889b8';
  drawRoundedRect(ctx, 834, 51, Math.max(8, 142 * dashPct), 8, 4);
  ctx.fill();

  ctx.restore();
}

function drawWaveBanner(ctx, state) {
  if (state.waveBannerTimer <= 0 && state.wave < 3) return;
  if (state.waveBannerTimer <= 0) return;

  const cx = ARENA.width * 0.5;
  const alpha = Math.min(1, state.waveBannerTimer * 1.3);
  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = 'rgba(9, 14, 34, 0.88)';
  ctx.strokeStyle = '#ffcf56';
  ctx.lineWidth = 2.8;
  drawRoundedRect(ctx, cx - 290, 114, 580, 62, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 26px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffe588';
  ctx.fillText(`WAVE ${state.wave} — ${getWaveTitle(state.wave)}`, cx, 145);

  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#7bf5ff';
  ctx.fillText(`WAVE CLEAR BONUS +${state.wave * 250}  •  BANK OFF WALLS TO OVERCHARGE`, cx, 166);
  ctx.restore();
}

function drawBossBar(ctx, state) {
  let boss = null;
  for (let i = 0; i < state.enemies.length; i += 1) {
    if (state.enemies[i].active && state.enemies[i].kind === 'titan') {
      boss = state.enemies[i];
      break;
    }
  }
  if (!boss) return;

  const cx = ARENA.width * 0.5;
  const barY = state.waveBannerTimer > 0 ? 186 : 112;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 34, 0.88)';
  ctx.strokeStyle = '#ff6b4a';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cx - 190, barY, 380, 32, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillStyle = '#ffcf70';
  ctx.fillText('CRUCIBLE TITAN', cx - 176, barY + 14);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd6dc';
  ctx.fillText(`${boss.hp} / ${boss.maxHp}`, cx + 176, barY + 14);

  const pct = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  drawRoundedRect(ctx, cx - 176, barY + 19, 352, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ff4b6e';
  drawRoundedRect(ctx, cx - 176, barY + 19, Math.max(8, 352 * pct), 7, 3);
  ctx.fill();
  ctx.restore();
}

function drawTitleOverlay(ctx, state) {
  const cx = ARENA.width * 0.5;

  ctx.save();
  ctx.textAlign = 'center';

  // Soft translucent title backdrop so live attract-mode foes never muddy typography
  const titleGlow = ctx.createRadialGradient(cx, 206, 20, cx, 206, 390);
  titleGlow.addColorStop(0, 'rgba(5, 9, 24, 0.86)');
  titleGlow.addColorStop(0.7, 'rgba(5, 9, 24, 0.56)');
  titleGlow.addColorStop(1, 'rgba(5, 9, 24, 0)');
  ctx.fillStyle = titleGlow;
  ctx.fillRect(cx - 420, 128, 840, 148);

  // Floating title emblem above arena action
  ctx.font = '900 68px system-ui, -apple-system, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(4, 7, 18, 0.94)';
  ctx.strokeText('SOLAR GLAIVE', cx, 212);

  const grad = ctx.createLinearGradient(cx - 220, 150, cx + 220, 224);
  grad.addColorStop(0, '#fff9d6');
  grad.addColorStop(0.5, '#ffd059');
  grad.addColorStop(1, '#4cf6ff');
  ctx.fillStyle = grad;
  ctx.fillText('SOLAR GLAIVE', cx, 212);

  ctx.font = '800 17px system-ui, sans-serif';
  ctx.strokeStyle = 'rgba(4, 7, 18, 0.9)';
  ctx.lineWidth = 5;
  ctx.strokeText('CELESTIAL FOUNDRY ARCADE — HURL, CURVE & BANK YOUR TETHERED BLADE', cx, 246);
  ctx.fillStyle = '#b9d4ff';
  ctx.fillText('CELESTIAL FOUNDRY ARCADE — HURL, CURVE & BANK YOUR TETHERED BLADE', cx, 246);

  // Sleek bottom control & CTA dock (leaves center arena hero clear!)
  ctx.fillStyle = 'rgba(6, 11, 26, 0.88)';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, cx - 420, 622, 840, 114, 18);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = '#dce8ff';
  ctx.fillText('WASD / ARROWS: MOVE  •  CLICK / SPACE: THROW GLAIVE  •  SHIFT: DASH  •  E / RMB: NOVA', cx, 656);

  const pulse = 0.85 + 0.15 * Math.sin(state.time * 5.2);
  ctx.fillStyle = `rgba(255, 208, 72, ${pulse.toFixed(2)})`;
  drawRoundedRect(ctx, cx - 195, 676, 390, 44, 22);
  ctx.fill();

  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillStyle = '#070a14';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', cx, 704);
  ctx.restore();
}

function drawPauseOverlay(ctx) {
  const cx = ARENA.width * 0.5;
  const cy = ARENA.height * 0.5;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 18, 0.68)';
  ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);

  ctx.fillStyle = 'rgba(10, 16, 38, 0.95)';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, cx - 220, cy - 95, 440, 190, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillStyle = '#ffe588';
  ctx.fillText('PAUSED', cx, cy - 22);

  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#d4e4ff';
  ctx.fillText('PRESS P, ESC OR CLICK TO RESUME', cx, cy + 26);
  ctx.fillStyle = '#92aad4';
  ctx.fillText('PRESS R TO RESTART   •   M TO TOGGLE AUDIO', cx, cy + 58);
  ctx.restore();
}

function drawGameOverOverlay(ctx, state, meta) {
  const cx = ARENA.width * 0.5;
  const cy = (ARENA.top + ARENA.bottom) * 0.5;
  const finalScore = state.score;
  const bestScore = Math.max(meta.best, finalScore);

  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 16, 0.68)';
  ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);

  ctx.fillStyle = 'rgba(8, 12, 30, 0.98)';
  ctx.strokeStyle = '#ff496e';
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, cx - 290, cy - 190, 580, 380, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 48px system-ui, sans-serif';
  ctx.fillStyle = '#ff577b';
  ctx.fillText('GAME OVER', cx, cy - 126);

  if (state.deathCause) {
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffa3b8';
    ctx.fillText(`DESTROYED BY ${state.deathCause.label} ON WAVE ${state.wave}`, cx, cy - 98);
  }

  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText('FINAL SCORE', cx - 125, cy - 66);
  ctx.fillText('BEST SCORE', cx + 125, cy - 66);

  ctx.font = '900 40px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(finalScore).padStart(6, '0'), cx - 125, cy - 28);
  ctx.fillStyle = '#ffd966';
  ctx.fillText(String(bestScore).padStart(6, '0'), cx + 125, cy - 28);

  // Stats row
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  drawRoundedRect(ctx, cx - 244, cy + 4, 488, 76, 12);
  ctx.fill();

  const stats = [
    ['WAVE', String(state.wave)],
    ['PEAK COMBO', `×${state.maxCombo}`],
    ['SLICED', String(state.kills)],
    ['GRAZES', String(state.grazes)],
  ];
  for (let i = 0; i < stats.length; i += 1) {
    const sx = cx - 183 + i * 122;
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText(stats[i][0], sx, cy + 30);
    ctx.font = '800 22px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#7bf5ff';
    ctx.fillText(stats[i][1], sx, cy + 60);
  }

  ctx.fillStyle = '#ffcf56';
  drawRoundedRect(ctx, cx - 190, cy + 108, 380, 48, 24);
  ctx.fill();

  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillStyle = '#080b16';
  ctx.fillText('PRESS ENTER, R OR CLICK TO RETRY', cx, cy + 139);
  ctx.restore();
}

function drawAimReticle(ctx, meta, state) {
  if (meta.screen !== 'play' || !meta.aim || !meta.aim.hasPointerAim) return;
  const ax = meta.aim.aimX;
  const ay = meta.aim.aimY;
  if (ay < ARENA.top) return;

  if (state.glaive.mode === 'docked') {
    const dx = ax - state.ship.x;
    const dy = ay - state.ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 34) {
      const len = Math.min(dist - 16, 130);
      const nx = dx / dist;
      const ny = dy / dist;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 214, 102, 0.34)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(state.ship.x + nx * 24, state.ship.y + ny * 24);
      ctx.lineTo(state.ship.x + nx * len, state.ship.y + ny * len);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(ax, ay);
  ctx.strokeStyle = state.glaive.mode === 'docked' ? 'rgba(255, 214, 102, 0.82)' : 'rgba(110, 246, 255, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.moveTo(-17, 0);
  ctx.lineTo(-7, 0);
  ctx.moveTo(7, 0);
  ctx.lineTo(17, 0);
  ctx.moveTo(0, -17);
  ctx.lineTo(0, -7);
  ctx.moveTo(0, 7);
  ctx.lineTo(0, 17);
  ctx.stroke();
  ctx.restore();
}

export function renderScene(ctx, state, meta) {
  ctx.save();

  if (state.shake > 0.4) {
    const sx = Math.sin(state.time * 67) * state.shake;
    const sy = Math.cos(state.time * 83) * state.shake;
    ctx.translate(sx, sy);
  }

  drawBackdrop(ctx, state);
  drawTelegraphs(ctx, state);
  drawPickups(ctx, state);
  drawEnemies(ctx, state);
  drawProjectiles(ctx, state);
  drawTetherAndGlaive(ctx, state);
  drawShip(ctx, state);
  drawEffects(ctx, state);

  if (state.damageFlash > 0) {
    ctx.fillStyle = `rgba(255, 38, 82, ${(state.damageFlash * 0.45).toFixed(2)})`;
    ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);
  }
  if (state.novaFlash > 0) {
    ctx.fillStyle = `rgba(255, 232, 130, ${(state.novaFlash * 0.25).toFixed(2)})`;
    ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);
  }

  ctx.restore();

  drawAimReticle(ctx, meta, state);
  drawHud(ctx, state, meta);
  drawWaveBanner(ctx, state);
  if (meta.screen === 'play') drawBossBar(ctx, state);

  if (meta.screen === 'title') drawTitleOverlay(ctx, state);
  else if (meta.screen === 'paused') drawPauseOverlay(ctx);
  else if (meta.screen === 'over') drawGameOverOverlay(ctx, state, meta);
}
