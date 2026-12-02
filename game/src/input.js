// Same-frame keyboard and mouse/pointer input controller for Solar Glaive.

import {
  ARENA,
  INPUT_CLICK,
  INPUT_CONFIRM,
  INPUT_DASH,
  INPUT_MUTE,
  INPUT_NOVA,
  INPUT_PAUSE,
  INPUT_RESTART,
  INPUT_THROW,
} from './config.js';

const MOVE_CODES = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
]);

export function createInput(canvas, mapToArena) {
  const heldKeys = new Set();
  let actionBits = 0;
  let aimX = ARENA.width * 0.65;
  let aimY = (ARENA.top + ARENA.bottom) * 0.5;
  let hasPointerAim = false;

  function updateAim(clientX, clientY) {
    if (typeof mapToArena !== 'function') return;
    const pt = mapToArena(clientX, clientY);
    if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
      aimX = pt.x;
      aimY = pt.y;
      hasPointerAim = true;
    }
  }

  function onKeyDown(event) {
    const code = event.code;
    if (
      MOVE_CODES.has(code) ||
      code === 'Space' ||
      code === 'Enter' ||
      code === 'KeyP' ||
      code === 'Escape'
    ) {
      event.preventDefault();
    }

    if (MOVE_CODES.has(code)) {
      heldKeys.add(code);
    }

    if (event.repeat) return;

    if (code === 'Enter') {
      actionBits |= INPUT_CONFIRM;
    } else if (code === 'Space') {
      actionBits |= INPUT_THROW;
    } else if (code === 'KeyE') {
      actionBits |= INPUT_NOVA;
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      actionBits |= INPUT_DASH;
    } else if (code === 'KeyP' || code === 'Escape') {
      actionBits |= INPUT_PAUSE;
    } else if (code === 'KeyR') {
      actionBits |= INPUT_RESTART;
    } else if (code === 'KeyM') {
      actionBits |= INPUT_MUTE;
    }
  }

  function onKeyUp(event) {
    heldKeys.delete(event.code);
  }

  function onPointerMove(event) {
    updateAim(event.clientX, event.clientY);
  }

  function onPointerDown(event) {
    updateAim(event.clientX, event.clientY);
    if (event.button === 2) {
      actionBits |= INPUT_NOVA;
      return;
    }
    if (event.button === 0) {
      actionBits |= INPUT_CLICK | INPUT_THROW;
    }
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onBlur() {
    heldKeys.clear();
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('contextmenu', onContextMenu);

  function consumeActions() {
    const bits = actionBits;
    actionBits = 0;
    return bits;
  }

  function readMoveAndAim() {
    let mx = 0;
    let my = 0;
    if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) mx -= 1;
    if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) mx += 1;
    if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) my -= 1;
    if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) my += 1;

    if (mx !== 0 && my !== 0) {
      const inv = 1 / Math.SQRT2;
      mx *= inv;
      my *= inv;
    }

    return {
      moveX: mx,
      moveY: my,
      aimX,
      aimY,
      hasPointerAim,
      throwPressed: false,
      novaPressed: false,
    };
  }

  function reset() {
    heldKeys.clear();
    actionBits = 0;
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('contextmenu', onContextMenu);
  }

  return {
    consumeActions,
    readMoveAndAim,
    reset,
    destroy,
  };
}
