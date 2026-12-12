// random.js — the seeded dice of the mountain.
// One file, one job: a small deterministic RNG (mulberry32) plus the few
// helpers the world builder and the fights use, so one seed always builds
// the same pass. No Math.random anywhere in the game: a run must replay.

/** A mulberry32 generator from a 32-bit seed. Returns floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Turn a seed string or number into a 32-bit seed. A plain number stays itself. */
export function seedFrom(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value >>> 0;
  const text = String(value ?? '1');
  if (/^-?\d+$/.test(text)) return parseInt(text, 10) >>> 0;
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** An integer in [min, max] from `rand`. */
export function int(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Pick one element of `list` from `rand`. */
export function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

/** A fresh Fisher-Yates shuffle of `list`, driven by `rand`. */
export function shuffle(rand, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
