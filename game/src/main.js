// Solar Glaive — Browser entry point, fixed-timestep loop, audio triggers, and showcase hook.

import {
  ARENA,
  BEST_STORAGE_KEY,
  EVT_GAMEOVER,
  FIXED_DT,
  INPUT_CLICK,
  INPUT_CONFIRM,
  INPUT_DASH,
  INPUT_MUTE,
  INPUT_NOVA,
  INPUT_PAUSE,
  INPUT_RESTART,
  INPUT_THROW,
} from './config.js';
import { createPrng } from './prng.js';
import { createInput } from './input.js';
import { createAudioEngine } from './audio.js';
import { createWorld } from './world.js';
import { renderScene } from './render.js';
import { isShowcaseShot, runShowcaseShot } from './showcase.js';

function readStoredBest() {
  try {
    const raw = window.localStorage.getItem(BEST_STORAGE_KEY);
    const parsed = Number.parseInt(raw || '0', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeStoredBest(score) {
  try {
    window.localStorage.setItem(BEST_STORAGE_KEY, String(Math.floor(score)));
  } catch {
    // Ignore storage restrictions in private modes
  }
}

function bootGame() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  canvas.width = ARENA.width;
  canvas.height = ARENA.height;
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('status');

  const params = new URLSearchParams(window.location.search);
  const shotName = (params.get('shot') || '').trim().toLowerCase();
  const showcaseMode = isShowcaseShot(shotName);
  const seedRaw = params.get('seed');
  const initialSeed =
    seedRaw !== null && seedRaw !== ''
      ? Number.parseInt(seedRaw, 10) || 1
      : showcaseMode
        ? 1
        : (Date.now() & 0x7fffffff) || 1;

  const prng = createPrng(initialSeed);
  const world = createWorld(prng);
  const audio = createAudioEngine(!showcaseMode);

  let screen = 'title';
  let best = readStoredBest();
  let accumulator = 0;
  let lastTimestamp = 0;

  function toArenaCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return { x: ARENA.width * 0.5, y: ARENA.height * 0.5 };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * ARENA.width,
      y: ((clientY - rect.top) / rect.height) * ARENA.height,
    };
  }

  const input = createInput(canvas, toArenaCoords);

  function syncDebugState() {
    window.__gameState = {
      screen,
      seed: initialSeed,
      shot: shotName || null,
      score: world.state.score,
      best: Math.max(best, world.state.score),
      lives: world.state.lives,
      wave: world.state.wave,
      combo: world.state.combo,
      novaCharge: Math.round(world.state.ship.novaCharge),
      gameOver: world.state.gameOver,
    };
    if (statusEl) {
      statusEl.textContent = `Screen ${screen}, Score ${world.state.score}, Lives ${world.state.lives}, Wave ${world.state.wave}`;
    }
  }

  if (showcaseMode) {
    window.__shotReady = false;
    const outcome = runShowcaseShot(shotName, world);
    screen = outcome.screen;
    best = Math.max(best, outcome.best);
    renderScene(ctx, world.state, { screen, best, muted: false, aim: null });
    syncDebugState();
    requestAnimationFrame(() => {
      renderScene(ctx, world.state, { screen, best, muted: false, aim: null });
      window.__shotReady = true;
    });
    return;
  }

  // Pre-seed attract arena on live title screen
  world.stepSeconds(1.8, {}, true);

  function startRun() {
    audio.unlock();
    const runSeed = seedRaw !== null && seedRaw !== '' ? initialSeed : (Date.now() & 0x7fffffff) || 1;
    prng.reset(runSeed);
    world.reset();
    input.reset();
    screen = 'play';
    accumulator = 0;
  }

  function tick() {
    let actions = input.consumeActions();
    const ctrl = input.readMoveAndAim();

    if (actions & INPUT_MUTE) {
      audio.toggleMute();
    }

    // Handle clickable HUD Pause & SFX Mute buttons cleanly in play/paused states
    if ((screen === 'play' || screen === 'paused') && (actions & INPUT_CLICK) && ctrl.aimY <= ARENA.hudHeight) {
      const x = ctrl.aimX;
      const y = ctrl.aimY;
      if (y >= 56 && y <= 88 && x >= ARENA.width - 268 && x <= ARENA.width - 203) {
        screen = screen === 'play' ? 'paused' : 'play';
      } else if (y >= 56 && y <= 88 && x >= ARENA.width - 202 && x <= ARENA.width - 138) {
        audio.toggleMute();
      }
      actions &= ~(INPUT_CLICK | INPUT_THROW);
      if (y <= ARENA.hudHeight) return;
    }

    if (screen === 'title') {
      if (actions & (INPUT_CONFIRM | INPUT_CLICK | INPUT_THROW)) {
        startRun();
        return;
      }
      const idleCtrl = {
        moveX: Math.cos(world.state.time * 0.8) * 0.45,
        moveY: Math.sin(world.state.time * 1.2) * 0.35,
        aimX: ARENA.width * 0.5 + Math.cos(world.state.time * 1.1) * 260,
        aimY: ARENA.height * 0.52 + Math.sin(world.state.time * 1.4) * 140,
        hasPointerAim: true,
        throwPressed: world.state.glaive.mode === 'docked' && Math.floor(world.state.time * 2) % 3 === 0,
        novaPressed: false,
      };
      world.step(FIXED_DT, idleCtrl, true);
      return;
    }

    if (screen === 'paused') {
      if (actions & (INPUT_PAUSE | INPUT_CLICK)) {
        screen = 'play';
      } else if (actions & INPUT_RESTART) {
        startRun();
      }
      return;
    }

    if (screen === 'over') {
      if (actions & (INPUT_CONFIRM | INPUT_CLICK | INPUT_RESTART)) {
        startRun();
      }
      return;
    }

    if (actions & INPUT_PAUSE) {
      screen = 'paused';
      return;
    }

    if (actions & INPUT_RESTART) {
      startRun();
      return;
    }

    ctrl.throwPressed = Boolean(actions & INPUT_THROW);
    ctrl.novaPressed = Boolean(actions & INPUT_NOVA);
    ctrl.dashPressed = Boolean(actions & INPUT_DASH);

    const events = world.step(FIXED_DT, ctrl, false);
    if (events) {
      audio.playEvents(events, world.state.combo);
    }

    if (world.state.score > best) {
      best = world.state.score;
      writeStoredBest(best);
    }

    if ((events & EVT_GAMEOVER) || world.state.gameOver || world.state.lives <= 0) {
      screen = 'over';
      if (world.state.score > best) {
        best = world.state.score;
        writeStoredBest(best);
      }
    }
  }

  function loop(ts) {
    if (!lastTimestamp) lastTimestamp = ts;
    const delta = Math.min(0.1, Math.max(0, (ts - lastTimestamp) / 1000));
    lastTimestamp = ts;
    accumulator += delta;

    while (accumulator >= FIXED_DT) {
      tick();
      accumulator -= FIXED_DT;
    }

    const aim = input.readMoveAndAim();
    renderScene(ctx, world.state, {
      screen,
      best,
      muted: audio.isMuted(),
      aim,
    });
    syncDebugState();
    requestAnimationFrame(loop);
  }

  window.__shotReady = true;
  syncDebugState();
  requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootGame);
} else {
  bootGame();
}
