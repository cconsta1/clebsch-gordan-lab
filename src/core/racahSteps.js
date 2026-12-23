// Where a nonzero coefficient comes from: the selection rules it passes and the
// Racah sum with its numbers. t = [tj1, tm1, tj2, tm2, tJ, tM] (doubled values).
//
//   <j1 m1 j2 m2 | J M> = sqrt(A) * S,   S = sum_k (-1)^k / D_k
//
// The 3j symbol has the same S; its A lacks the factor 2J+1 and it carries a phase.

import { fact, gcd } from "./bigint.js";
import { racahArgs, summationRange } from "./cg.js";
import { spinText } from "./format.js";

const MAX_TERMS = 6; // more terms, or longer numbers, would not be readable
const MAX_DIGITS = 14;

const reduce = (p, q) => {
  const g = gcd(p < 0n ? -p : p, q);
  return { p: p / g, q: q / g };
};

const denominator = ({ c, g, jj, u, v }, k) =>
  fact(k) * fact(c - k) * fact(g - k) * fact(jj - k) * fact(u + k) * fact(v + k);

const squarePrefactor = (tJ, { a, b, c, d, e, f, g, h, i, jj }, symbol3j) =>
  reduce(
    (symbol3j ? 1n : BigInt(tJ + 1)) * fact(a) * fact(b) * fact(c) * fact(e) * fact(f) *
      fact(g) * fact(h) * fact(i) * fact(jj),
    fact(d));

const sumTerms = (terms) =>
  terms.reduce((acc, { sign, d }) => reduce(acc.p * d + BigInt(sign) * acc.q, acc.q * d), { p: 0n, q: 1n });

const isShort = (n) => n.toString().length <= MAX_DIGITS;

// { kmin, kmax, count } always; { A, terms, S } only when short enough to read
export const racahSteps = (t, { symbol3j = false } = {}) => {
  const args = racahArgs(...t);
  const { kmin, kmax } = summationRange(args);
  const range = { kmin, kmax, count: kmax - kmin + 1 };
  if (range.count > MAX_TERMS || args.d > 60) return range;
  const terms = Array.from({ length: range.count }, (_, i) => {
    const k = kmin + i;
    return { k, sign: k % 2 === 0 ? 1 : -1, d: denominator(args, k) };
  });
  const A = squarePrefactor(t[4], args, symbol3j);
  const S = sumTerms(terms);
  const readable = [A.p, A.q, S.p, S.q, ...terms.map(({ d }) => d)].every(isShort);
  return readable ? { ...range, A, terms, S } : range;
};

const signed = (t) => (t < 0 ? `(${spinText(t)})` : spinText(t));

// The rules a nonzero coefficient satisfies, with its own numbers in them
export const passedRules = ([tj1, tm1, tj2, tm2, tJ, tM], { symbol3j = false } = {}) => {
  const [J, sum] = symbol3j
    ? ["j₃", `m₁ + m₂ + m₃ = ${spinText(tm1)} + ${signed(tm2)} + ${signed(-tM)} = 0`]
    : ["J", `m₁ + m₂ = ${spinText(tm1)} + ${signed(tm2)} = ${spinText(tM)} = M`];
  return [
    { name: "Projections", detail: sum },
    {
      name: "Triangle rule",
      detail: `|j₁ − j₂| ≤ ${J} ≤ j₁ + j₂: ${spinText(Math.abs(tj1 - tj2))} ≤ ${spinText(tJ)} ≤ ${spinText(tj1 + tj2)}`,
    },
  ];
};

const fractionTex = ({ p, q }) => {
  const sign = p < 0n ? "-" : "", n = p < 0n ? -p : p;
  return q === 1n ? `${sign}${n}` : `${sign}\\frac{${n}}{${q}}`;
};

// { A, S } as LaTeX lines, or null when the numbers are too long to show
export const racahLatex = ({ A, terms, S }) => {
  if (!terms) return null;
  const sum = terms.map(({ sign, d }, i) =>
    `${sign < 0 ? "-" : i > 0 ? "+" : ""}${d === 1n ? "1" : `\\frac{1}{${d}}`}`).join(" ");
  const total = fractionTex(S);
  return { A: `A = ${fractionTex(A)}`, S: sum === total ? `S = ${sum}` : `S = ${sum} = ${total}` };
};
