// Pre-allocated entity object pools and initial world state factory for Solar Glaive.

import { ARENA, GLAIVE_TUNING, STARTING_LIVES, WAVE_DURATION_SEC } from './config.js';

export function buildPool(count, factory) {
  const pool = new Array(count);
  for (let i = 0; i < count; i += 1) {
    pool[i] = factory(i);
  }
  return pool;
}

export function acquireSlot(pool) {
  for (let i = 0; i < pool.length; i += 1) {
    if (!pool[i].active) return pool[i];
  }
  return null;
}

export function createInitialState() {
  const centerX = (ARENA.left + ARENA.right) * 0.5;
  const centerY = (ARENA.top + ARENA.bottom) * 0.5;

  return {
    time: 0,
    score: 0,
    lives: STARTING_LIVES,
    credits: 1,
    wave: 1,
    waveElapsed: 0,
    waveDuration: WAVE_DURATION_SEC,
    waveBannerTimer: 0,
    combo: 1,
    maxCombo: 1,
    comboTimer: 0,
    kills: 0,
    grazes: 0,
    perfectCatches: 0,
    gameOver: false,
    shake: 0,
    hitStop: 0,
    damageFlash: 0,
    novaFlash: 0,
    deathCause: null,
    wallFlash: { top: 0, right: 0, bottom: 0, left: 0 },
    ship: {
      x: centerX - 180,
      y: centerY,
      vx: 0,
      vy: 0,
      angle: 0,
      thrust: 0,
      invuln: 0,
      dashInvuln: 0,
      shield: false,
      grazeCd: 0,
      novaCharge: 35,
      catchBoostTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      ghosts: [],
    },
    glaive: {
      mode: 'docked',
      x: centerX - 150,
      y: centerY,
      vx: 0,
      vy: 0,
      spin: 0,
      radius: GLAIVE_TUNING.baseRadius,
      outTimer: 0,
      bounces: 0,
      overcharged: false,
      hitsThisThrow: 0,
      trail: [],
    },
    director: {
      spawnTimer: 0.9,
      specialTimer: 3.4,
      pickupTimer: 5.5,
      pairCounter: 1,
    },
    enemies: buildPool(56, () => ({
      active: false,
      kind: 'dart',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 19,
      hp: 1,
      maxHp: 1,
      angle: 0,
      spin: 0,
      phase: 0,
      timer: 0,
      state: 'move',
      aimX: 0,
      aimY: 0,
      cx: 0,
      cy: 0,
      orbitRadius: 46,
      orbitAngle: 0,
      pairId: 0,
      shieldAngle: 0,
      hitFlash: 0,
      grazeLock: 0,
    })),
    projectiles: buildPool(56, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 8,
      life: 0,
      color: '#ff4976',
      grazeLock: 0,
    })),
    pickups: buildPool(44, () => ({
      active: false,
      kind: 'shard',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 12,
      value: 75,
      phase: 0,
      life: 14,
    })),
    particles: buildPool(240, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      life: 0,
      maxLife: 0.4,
      color: '#ffd166',
    })),
    shockwaves: buildPool(16, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 10,
      maxRadius: 140,
      life: 0,
      maxLife: 0.4,
      color: '#ffce54',
      lineWidth: 4,
    })),
    popups: buildPool(28, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -36,
      text: '',
      color: '#ffffff',
      scale: 1,
      life: 0,
      maxLife: 0.9,
    })),
  };
}
