// 3j symmetries (exact) and orthogonality (fixed point, 60 digits).

import { describe, it, expect } from "vitest";
import { wig3jjExact } from "../../src/core/wigxj/api.js";
import { sameResult, negateResult, toSignPQ } from "../../src/core/wigxj/result.js";
import { isqrt } from "../../src/core/bigint.js";
import { seededRandom, random3j } from "../helpers/random.js";

// (-1)^(j1+j2+j3)
const oddSum = ([tj1, tj2, tj3]) => ((tj1 + tj2 + tj3) / 2) % 2 === 1;

const permute = ([a, b, c, x, y, z], [i, j, k]) => {
  const tj = [a, b, c], tm = [x, y, z];
  return [tj[i], tj[j], tj[k], tm[i], tm[j], tm[k]];
};

const EVEN = [[1, 2, 0], [2, 0, 1]];
const ODD = [[1, 0, 2], [0, 2, 1], [2, 1, 0]];

const rand = seededRandom(42);
const cases = Array.from({ length: 150 }, () => random3j(rand, 40));

const withPhase = (r, t) => (oddSum(t) ? negateResult(r) : r);

describe("3j symmetries", () => {
  it("even (cyclic) column permutations leave the symbol unchanged", () => {
    for (const t of cases)
      for (const p of EVEN) expect(sameResult(wig3jjExact(...permute(t, p)), wig3jjExact(...t))).toBe(true);
  });

  it("odd permutations multiply by (-1)^(j1+j2+j3)", () => {
    for (const t of cases)
      for (const p of ODD) expect(sameResult(wig3jjExact(...permute(t, p)), withPhase(wig3jjExact(...t), t))).toBe(true);
  });

  it("m -> -m multiplies by (-1)^(j1+j2+j3)", () => {
    for (const t of cases) {
      const flipped = [t[0], t[1], t[2], -t[3], -t[4], -t[5]];
      expect(sameResult(wig3jjExact(...flipped), withPhase(wig3jjExact(...t), t))).toBe(true);
    }
  });
});

// Fixed-point value * 10^P of a 3j symbol
const fixed = (t, scale) => {
  const { sign, p, q } = toSignPQ(wig3jjExact(...t));
  return BigInt(sign) * isqrt((p * scale * scale) / q);
};

// sum over m1, m2 of (2j3+1) (j1 j2 j3; m1 m2 m3) (j1 j2 j3'; m1 m2 m3), m3 = -m1-m2 fixed
const overlap = (tj1, tj2, tj3, tj3p, tm3, scale) => {
  let s = 0n;
  for (let tm1 = -tj1; tm1 <= tj1; tm1 += 2) {
    const tm2 = -tm3 - tm1;
    if (Math.abs(tm2) > tj2) continue;
    s += fixed([tj1, tj2, tj3, tm1, tm2, tm3], scale) * fixed([tj1, tj2, tj3p, tm1, tm2, tm3], scale);
  }
  return BigInt(tj3 + 1) * s;
};

describe("3j orthogonality", () => {
  it("sum_{m1 m2} (2j3+1) (..j3..)(..j3'..) = delta(j3, j3') for all 2j <= 6", () => {
    const scale = 10n ** 60n, one = scale * scale, tol = 10n ** 70n;
    for (let tj1 = 0; tj1 <= 6; tj1++)
      for (let tj2 = 0; tj2 <= 6; tj2++)
        for (let tj3 = Math.abs(tj1 - tj2); tj3 <= tj1 + tj2; tj3 += 2)
          for (let tj3p = Math.abs(tj1 - tj2); tj3p <= tj1 + tj2; tj3p += 2)
            for (let tm3 = -Math.min(tj3, tj3p); tm3 <= Math.min(tj3, tj3p); tm3 += 2) {
              const diff = overlap(tj1, tj2, tj3, tj3p, tm3, scale) - (tj3 === tj3p ? one : 0n);
              expect((diff < 0n ? -diff : diff) < tol, `${tj1} ${tj2} ${tj3} ${tj3p} ${tm3}`).toBe(true);
            }
  });
});
