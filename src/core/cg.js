// Clebsch-Gordan coefficients: exact (BigInt) and naive float.
// Ported from reference/cg.js, sections 3 and 5. Same algorithm, split into helpers.
//
//  <j1 m1 j2 m2 | J M> = sqrt(A) * S
//
//  A = (2J+1) (J+j1-j2)! (J-j1+j2)! (j1+j2-J)! (J+M)! (J-M)!
//      (j1-m1)! (j1+m1)! (j2-m2)! (j2+m2)! / (j1+j2+J+1)!
//
//  S = sum_k (-1)^k / [ k! (j1+j2-J-k)! (j1-m1-k)! (j2+m2-k)!
//                       (J-j2+m1+k)! (J-j1-m2+k)! ]
//
//  Trick: multiply S by a common factor Mc so every term becomes an
//  integer (ratio of factorials). Then S = I / Mc exactly, and
//  CG^2 = A * I^2 / Mc^2 is a reduced fraction p/q.
//
//  Result object: { sign: -1 | 0 | 1, p: BigInt, q: BigInt }
//  meaning  CG = sign * sqrt(p / q)

import { fact, factRatio, gcd } from "./bigint.js";
import { parseSpin, selectionRule } from "./spin.js";

export const ZERO = Object.freeze({ sign: 0, p: 0n, q: 1n });

// Factorial arguments of the Racah formula. Only valid after selectionRule passes;
// then all are non-negative integers except u and v.
export const racahArgs = (tj1, tm1, tj2, tm2, tJ, tM) => ({
  a: (tJ + tj1 - tj2) / 2,
  b: (tJ - tj1 + tj2) / 2,
  c: (tj1 + tj2 - tJ) / 2,
  d: (tj1 + tj2 + tJ) / 2 + 1,
  e: (tJ + tM) / 2,
  f: (tJ - tM) / 2,
  g: (tj1 - tm1) / 2,
  h: (tj1 + tm1) / 2,
  i: (tj2 - tm2) / 2,
  jj: (tj2 + tm2) / 2,
  u: (tJ - tj2 + tm1) / 2, // may be negative
  v: (tJ - tj1 - tm2) / 2, // may be negative
});

// Summation range: every factorial argument must be >= 0
export const summationRange = ({ c, g, jj, u, v }) => ({
  kmin: Math.max(0, -u, -v),
  kmax: Math.min(c, g, jj),
});

// ---------------------------------------------------------------------------
// Exact version
// ---------------------------------------------------------------------------

// Prefactor A = N / D
const prefactor = (tJ, { a, b, c, d, e, f, g, h, i, jj }) => ({
  N: BigInt(tJ + 1) * fact(a) * fact(b) * fact(c) *
     fact(e) * fact(f) * fact(g) * fact(h) * fact(i) * fact(jj),
  D: fact(d),
});

// Term k of S, multiplied by Mc: an exact integer
const scaledTerm = ({ c, g, jj, u, v }, kmin, kmax, k) =>
  factRatio(kmax, k) *
  factRatio(c - kmin, c - k) *
  factRatio(g - kmin, g - k) *
  factRatio(jj - kmin, jj - k) *
  factRatio(u + kmax, u + k) *
  factRatio(v + kmax, v + k);

// I = Mc * S (alternating sum of integers)
const racahSum = (args, kmin, kmax) => {
  let I = 0n;
  for (let k = kmin; k <= kmax; k++) {
    const term = scaledTerm(args, kmin, kmax, k);
    I += k % 2 === 0 ? term : -term;
  }
  return I;
};

// Common multiplier Mc that makes each term of S an integer
const commonMultiplier = ({ c, g, jj, u, v }, kmin, kmax) =>
  fact(kmax) * fact(c - kmin) * fact(g - kmin) *
  fact(jj - kmin) * fact(u + kmax) * fact(v + kmax);

const reduceFraction = (p, q) => {
  const r = gcd(p, q);
  return { p: p / r, q: q / r };
};

export const cgExact = (tj1, tm1, tj2, tm2, tJ, tM) => {
  if (selectionRule(tj1, tm1, tj2, tm2, tJ, tM) !== null) return ZERO;
  const args = racahArgs(tj1, tm1, tj2, tm2, tJ, tM);
  const { N, D } = prefactor(tJ, args);
  const { kmin, kmax } = summationRange(args);
  if (kmin > kmax) return ZERO;
  const I = racahSum(args, kmin, kmax);
  if (I === 0n) return ZERO;
  const Mc = commonMultiplier(args, kmin, kmax);
  const { p, q } = reduceFraction(N * I * I, D * Mc * Mc);
  return { sign: I > 0n ? 1 : -1, p, q };
};

// Convenience wrapper taking strings or numbers like "3/2", 1, "-1/2"
export const cg = (j1, m1, j2, m2, J, M) =>
  cgExact(...[j1, m1, j2, m2, J, M].map((s) => parseSpin(s)));

export const sameExact = (x, y) => x.sign === y.sign && x.p === y.p && x.q === y.q;

export const negate = (r) => (r.sign === 0 ? r : { sign: -r.sign, p: r.p, q: r.q });

// ---------------------------------------------------------------------------
// Naive floating point version (for the precision comparison).
// Same Racah formula, log-factorials, plain double precision sum.
// ---------------------------------------------------------------------------

const LOGF = [0];

export const logFact = (n) => {
  for (let i = LOGF.length; i <= n; i++) LOGF.push(LOGF[i - 1] + Math.log(i));
  return LOGF[n];
};

// log A (summation order kept identical to the reference for bit-equal floats)
const logPrefactor = (tJ, { a, b, c, d, e, f, g, h, i, jj }) =>
  Math.log(tJ + 1) + logFact(a) + logFact(b) + logFact(c) +
  logFact(e) + logFact(f) + logFact(g) + logFact(h) +
  logFact(i) + logFact(jj) - logFact(d);

const logDenominator = ({ c, g, jj, u, v }, k) =>
  logFact(k) + logFact(c - k) + logFact(g - k) +
  logFact(jj - k) + logFact(u + k) + logFact(v + k);

export const cgFloat = (tj1, tm1, tj2, tm2, tJ, tM) => {
  if (selectionRule(tj1, tm1, tj2, tm2, tJ, tM) !== null) return 0;
  const args = racahArgs(tj1, tm1, tj2, tm2, tJ, tM);
  const logA = logPrefactor(tJ, args);
  const { kmin, kmax } = summationRange(args);
  let sum = 0;
  for (let k = kmin; k <= kmax; k++) {
    const term = Math.exp(0.5 * logA - logDenominator(args, k));
    sum += k % 2 === 0 ? term : -term;
  }
  return sum;
};
