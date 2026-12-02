// Zero-dependency procedural Web Audio synthesizer for arcade combat feedback.

import {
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
} from './config.js';

export function createAudioEngine(enabled = true) {
  let ctx = null;
  let muted = !enabled;

  function ensureContext() {
    if (!enabled || muted) return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function synthTone(freqStart, freqEnd, duration, wave = 'triangle', volume = 0.11, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playEvents(events, combo = 1) {
    if (!enabled || muted || !events) return;

    if (events & EVT_THROW) {
      synthTone(260, 620, 0.11, 'triangle', 0.11);
      synthTone(520, 880, 0.08, 'sine', 0.07, 0.02);
    }
    if (events & EVT_RECALL) {
      synthTone(540, 320, 0.10, 'sine', 0.09);
    }
    if (events & EVT_BOUNCE) {
      synthTone(740, 980, 0.07, 'square', 0.06);
    }
    if (events & EVT_CATCH) {
      synthTone(440, 660, 0.09, 'triangle', 0.10);
      synthTone(880, 1175, 0.12, 'sine', 0.08, 0.04);
    }
    if (events & EVT_KILL) {
      const pitch = 300 + Math.min(combo, 8) * 45;
      synthTone(pitch, pitch * 0.45, 0.14, 'sawtooth', 0.09);
      synthTone(pitch * 1.5, pitch * 2.0, 0.10, 'triangle', 0.08, 0.02);
    }
    if (events & EVT_CLANG) {
      synthTone(210, 145, 0.09, 'square', 0.08);
    }
    if (events & EVT_SHARD) {
      const scale = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
      const f = scale[Math.min(combo - 1, scale.length - 1)] || 587.33;
      synthTone(f, f * 1.25, 0.11, 'sine', 0.09);
    }
    if (events & EVT_GRAZE) {
      synthTone(980, 1320, 0.05, 'sine', 0.045);
    }
    if (events & EVT_NOVA) {
      synthTone(160, 48, 0.42, 'sawtooth', 0.16);
      synthTone(880, 220, 0.34, 'triangle', 0.12, 0.02);
      synthTone(1320, 660, 0.28, 'sine', 0.09, 0.06);
    }
    if (events & EVT_SHIELD_BREAK) {
      synthTone(760, 290, 0.24, 'triangle', 0.13);
    }
    if (events & EVT_WAVE) {
      synthTone(392.0, 392.0, 0.12, 'triangle', 0.11, 0);
      synthTone(523.25, 523.25, 0.12, 'triangle', 0.11, 0.09);
      synthTone(659.25, 783.99, 0.24, 'sine', 0.12, 0.18);
    }
    if (events & EVT_DASH) {
      synthTone(640, 220, 0.12, 'triangle', 0.10);
      synthTone(960, 480, 0.08, 'sine', 0.06, 0.01);
    }
    if (events & EVT_BOSS_KILL) {
      synthTone(261.63, 523.25, 0.22, 'triangle', 0.14, 0);
      synthTone(329.63, 659.25, 0.22, 'triangle', 0.13, 0.08);
      synthTone(523.25, 1046.5, 0.36, 'sine', 0.14, 0.16);
    }
    if (events & EVT_DAMAGE) {
      synthTone(145, 48, 0.30, 'sawtooth', 0.16);
    }
    if (events & EVT_GAMEOVER) {
      synthTone(329.63, 246.94, 0.24, 'triangle', 0.13, 0.04);
      synthTone(246.94, 146.83, 0.45, 'sine', 0.14, 0.22);
    }
  }

  function toggleMute() {
    if (!enabled) return true;
    muted = !muted;
    if (!muted) ensureContext();
    return muted;
  }

  return {
    unlock: ensureContext,
    playEvents,
    toggleMute,
    isMuted: () => muted,
  };
}
