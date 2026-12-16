// Deterministic pseudo-random numbers. Every illustration is rebuilt from these streams, so a given
// seed always paints the same alley, reef, village or greenhouse — and both panels of a pair use the
// same stream, which is what keeps them near-identical apart from the planted differences.

/** Mulberry32: 32 bits of state, one multiply-xor round per value, plenty for scenery. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Folds a string into a 32-bit seed (FNV-1a), so "cover" and "reef" start from different scenery. */
export function seedFromString(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Mixes a base seed with a salt (set index, panel side, layer) without losing determinism. */
export function mixSeed(seed, salt) {
  let hash = (Math.imul(seed >>> 0, 0x9e3779b1) + Math.imul(salt >>> 0, 0x85ebca6b) + 0x7f4a7c15) >>> 0;
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x2c1b3c6d) >>> 0;
  hash ^= hash >>> 12;
  hash = Math.imul(hash, 0x297a2d39) >>> 0;
  hash ^= hash >>> 15;
  return hash >>> 0;
}

/**
 * The generator handed to scene code: the raw `next()` plus the few conveniences scenery needs.
 * `int` is inclusive on both ends; `pick` returns undefined on an empty list rather than throwing.
 */
export function createRandom(seed) {
  const next = mulberry32(seed >>> 0);
  const api = {
    next,
    float: (min = 0, max = 1) => min + (max - min) * next(),
    int: (min, max) => Math.floor(min + (max - min + 1) * next()),
    pick: (list) => (list.length === 0 ? undefined : list[Math.floor(next() * list.length)]),
    chance: (probability) => next() < probability,
    sign: () => (next() < 0.5 ? -1 : 1),
    /** A shuffled copy, so callers keep their source arrays intact. */
    shuffle: (list) => {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
  return api;
}

/** The stream one panel of one set paints from: same seed and set index means the same picture. */
export function sceneSeed(seed, setIndex) {
  return mixSeed(seed, 1000 + setIndex * 37);
}
