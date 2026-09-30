// Seeded pseudo-random numbers, so benchmarks and tests are reproducible.

// mulberry32: small, fast, deterministic; returns a function giving [0, 1)
export const seededRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const randomInt = (rand, lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

// Random doubled projection with the right parity: -tj, -tj+2, ..., tj
export const randomM = (rand, tj) => -tj + 2 * randomInt(rand, 0, tj);
