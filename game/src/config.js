// Solar Glaive — Arena geometry, wave definitions, tuning constants, and color palette.

export const ARENA = Object.freeze({
  width: 1280,
  height: 800,
  hudHeight: 90,
  padX: 38,
  padBottom: 34,
  left: 38,
  right: 1242,
  top: 104,
  bottom: 766,
});

export const FIXED_DT = 1 / 60;
export const STARTING_LIVES = 3;
export const MAX_COMBO = 8;
export const COMBO_DECAY_SEC = 4.2;
export const WAVE_DURATION_SEC = 15.0;
export const BEST_STORAGE_KEY = 'solar-glaive.best.v1';

export const SHIP_TUNING = Object.freeze({
  radius: 20,
  accel: 2450,
  maxSpeed: 470,
  drag: 6.4,
  invulnSec: 2.0,
  grazeRadius: 62,
  grazeCooldown: 0.22,
  dashSpeed: 980,
  dashDuration: 0.16,
  dashCooldown: 1.35,
});

export const GLAIVE_TUNING = Object.freeze({
  baseRadius: 23,
  overchargeRadius: 31,
  launchSpeed: 1040,
  minReturnSpeed: 640,
  maxReturnSpeed: 1220,
  maxOutSeconds: 0.56,
  catchDistance: 36,
  curveSteerStrength: 1.55,
  maxBounces: 3,
});

// Input action bitmask flags
export const INPUT_CONFIRM = 1;
export const INPUT_PAUSE = 2;
export const INPUT_THROW = 4;
export const INPUT_NOVA = 8;
export const INPUT_MUTE = 16;
export const INPUT_RESTART = 32;
export const INPUT_CLICK = 64;
export const INPUT_DASH = 128;

// Simulation event bitmask flags
export const EVT_THROW = 1;
export const EVT_RECALL = 2;
export const EVT_CATCH = 4;
export const EVT_KILL = 8;
export const EVT_BOUNCE = 16;
export const EVT_SHARD = 32;
export const EVT_GRAZE = 64;
export const EVT_NOVA = 128;
export const EVT_DAMAGE = 256;
export const EVT_SHIELD_BREAK = 512;
export const EVT_WAVE = 1024;
export const EVT_GAMEOVER = 2048;
export const EVT_CLANG = 4096;
export const EVT_DASH = 8192;
export const EVT_BOSS_KILL = 16384;

export const PALETTE = Object.freeze({
  skyDeep: '#050814',
  skyMid: '#0b132b',
  skyGlow: '#171a38',
  brass: '#e6b44c',
  brassDim: '#6f5524',
  hudBg: 'rgba(6, 10, 24, 0.90)',
  shipCore: '#f4fcff',
  shipTrim: '#2cf2ff',
  glaiveCore: '#fff9d6',
  glaiveFlame: '#ffae2b',
  glaiveOver: '#ff52e5',
  dart: '#ff335f',
  orbiter: '#ff48b0',
  sniper: '#b94dff',
  charger: '#ff661a',
  bastion: '#d87e28',
  shard: '#2effc3',
  crown: '#ffd94a',
  shield: '#4ce3ff',
  danger: '#ff2b4f',
  textMain: '#f8fbff',
  textMuted: '#9fb2d4',
});

export const WAVE_TITLES = Object.freeze([
  'AWAKENING FORGE',
  'TWIN PENDULUMS',
  'MAGMA VORTEX',
  'SOLAR ECLIPSE',
  'CRIMSON ASTROLABE',
  'CELESTIAL SIEGE',
  'APEX FURNACE',
]);

export function getWaveTitle(waveNumber) {
  const idx = Math.max(0, (Math.floor(waveNumber) - 1) % WAVE_TITLES.length);
  return WAVE_TITLES[idx];
}
