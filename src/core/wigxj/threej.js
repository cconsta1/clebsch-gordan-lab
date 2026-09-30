// Wigner 3j symbol by the Racah formula, evaluated the way Johansson & Forssén
// describe (Sec. II), with doubled arguments t = [tj1, tj2, tj3, tm1, tm2, tm3]:
//
//  (j1 j2 j3; m1 m2 m3) = (-1)^(j1-j2-m3)
//    * sqrt( Delta(j1,j2,j3) (j1+m1)!(j1-m1)!(j2+m2)!(j2-m2)!(j3+m3)!(j3-m3)! )
//    * sum_k (-1)^k / [ k! (j3-j2+k+m1)! (j3-j1+k-m2)! (j1+j2-j3-k)! (j1-k-m1)! (j2-k+m2)! ]
//
// Assembly: the sum's common factor goes out front and the root is split into
// s (odd exponents) and an exact half. Positive exponents of (common + half)
// multiply n, negative ones form q.

import { trivialZero, accidentalZero } from "./zeros.js";
import { addTriangle } from "./triangle.js";
import { alternatingSum } from "./sum.js";
import { addInto, splitRoot, productOfPowers, productOfFlagged, positivePart, negativePart } from "./pexp.js";
import { makeResult, ZERO_RESULT } from "./result.js";

// Largest factorial argument: (j1+j2+j3+1)! in Delta
export const largestFactorial = ([tj1, tj2, tj3]) => (tj1 + tj2 + tj3) / 2 + 1;

// Everything under the square root, times an optional extra integer (2J+1 for CG)
const rootTuple = (table, [tj1, tj2, tj3, tm1, tm2, tm3], length, rootFactor) => {
  const tuple = addTriangle(table, new Int32Array(length), tj1, tj2, tj3);
  for (const [tj, tm] of [[tj1, tm1], [tj2, tm2], [tj3, tm3]]) {
    table.addFactorial(tuple, (tj + tm) / 2, +1);
    table.addFactorial(tuple, (tj - tm) / 2, +1);
  }
  if (rootFactor > 1) table.addInteger(tuple, rootFactor, +1);
  return tuple;
};

// Denominator factorials of the sum: three grow with k, three shrink
export const sumSpec = ([tj1, tj2, tj3, tm1, tm2]) => {
  const up = [0, (tj3 - tj2 + tm1) / 2, (tj3 - tj1 - tm2) / 2];
  const down = [(tj1 + tj2 - tj3) / 2, (tj1 - tm1) / 2, (tj2 + tm2) / 2];
  return {
    kmin: Math.max(0, ...up.map((base) => -base)), // the 0 also avoids a -0
    kmax: Math.min(...down),
    numerator: [],
    denominator: [...up.map((base) => ({ base, dir: +1 })), ...down.map((base) => ({ base, dir: -1 }))],
  };
};

// (-1)^(j1-j2-m3) as a BigInt
const phase = ([tj1, tj2, , , , tm3]) => (Math.abs((tj1 - tj2 - tm3) / 2) % 2 === 0 ? 1n : -1n);

// Final exponents -> n (with the sum and phase), s, q
const assemble = (t, primes, sum, common, root) => {
  const { odd, half } = splitRoot(root);
  const final = addInto(half, common);
  const n = phase(t) * sum * productOfPowers(final, primes, positivePart);
  return makeResult(n, productOfFlagged(odd, primes), productOfPowers(final, primes, negativePart));
};

// Every intermediate stage, for tests and debugging. rootFactor multiplies under the root.
export const threeJStages = (table, t, rootFactor = 1) => {
  const zero = trivialZero(t);
  if (zero) return { zero, result: ZERO_RESULT };
  const maxN = largestFactorial(t);
  table.ensure(maxN);
  const length = table.primeCount(maxN);
  const spec = sumSpec(t);
  const sum = alternatingSum(table, spec, length);
  if (sum.sum === 0n) return { zero: accidentalZero(t), spec, sum, result: ZERO_RESULT };
  const root = rootTuple(table, t, length, rootFactor);
  return { zero: null, spec, sum, root, result: assemble(t, table.primes(), sum.sum, sum.common, root) };
};

export const threeJExact = (table, t, rootFactor = 1) => threeJStages(table, t, rootFactor).result;
