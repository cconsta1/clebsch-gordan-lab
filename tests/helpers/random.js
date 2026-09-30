// Seeded random symbols, so failures are reproducible.

import { seededRandom, randomInt, randomM } from "../../src/core/random.js";

export { seededRandom };

// Random 3j arguments [tj1, tj2, tj3, tm1, tm2, tm3] that pass every trivial-zero rule
export const random3j = (rand, maxTwoJ) => {
  for (;;) {
    const tj1 = randomInt(rand, 0, maxTwoJ), tj2 = randomInt(rand, 0, maxTwoJ);
    const lo = Math.abs(tj1 - tj2), hi = Math.min(tj1 + tj2, maxTwoJ);
    if (hi < lo) continue;
    const tj3 = lo + 2 * randomInt(rand, 0, Math.floor((hi - lo) / 2));
    const tm1 = randomM(rand, tj1), tm2 = randomM(rand, tj2), tm3 = -tm1 - tm2;
    if (Math.abs(tm3) <= tj3) return [tj1, tj2, tj3, tm1, tm2, tm3];
  }
};

// Random CG arguments [tj1, tm1, tj2, tm2, tJ, tM] with m1 + m2 = M and a valid triangle
export const randomCg = (rand, maxTwoJ) => {
  const [tj1, tj2, tJ, tm1, tm2, tm3] = random3j(rand, maxTwoJ);
  return [tj1, tm1, tj2, tm2, tJ, -tm3];
};
