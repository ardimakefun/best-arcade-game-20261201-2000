// Deterministic Mulberry32 PRNG so gameplay runs and showcase captures reproduce identically.

export function createPrng(seed = 1) {
  const baseSeed = (Number(seed) >>> 0) || 1;
  let state = baseSeed;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return min + (max - min) * next();
  }

  function int(min, max) {
    return Math.floor(range(min, max + 1));
  }

  function chance(probability) {
    return next() < probability;
  }

  function pick(items) {
    return items[Math.floor(next() * items.length)];
  }

  function reset(nextSeed = baseSeed) {
    state = (Number(nextSeed) >>> 0) || 1;
  }

  return {
    get seed() {
      return baseSeed;
    },
    next,
    range,
    int,
    chance,
    pick,
    reset,
  };
}
