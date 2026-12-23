// Output formatting for exact results { sign, p, q } meaning sign * sqrt(p / q).
// formatExact, toDecimal, toNumber are ported from reference/cg.js, section 4.

import { isqrt } from "./bigint.js";

const signPrefix = (r) => (r.sign < 0 ? "-" : "");

const digitCount = (n) => n.toString().length;

// Both p and q perfect squares: the coefficient is rational
const rationalRoot = (r) => {
  const sp = isqrt(r.p), sq = isqrt(r.q);
  return sp * sp === r.p && sq * sq === r.q ? { sp, sq } : null;
};

// Exact symbolic form, e.g. "-√(2/3)", "1/2", "0"
export const formatExact = (r, maxLen = 80) => {
  if (r.sign === 0) return "0";
  const s = signPrefix(r);
  const root = rationalRoot(r);
  if (root) return s + (root.sq === 1n ? `${root.sp}` : `${root.sp}/${root.sq}`);
  const body = r.q === 1n ? `√${r.p}` : `√(${r.p}/${r.q})`;
  if (body.length <= maxLen) return s + body;
  return `${s}√(p/q)  [p: ${digitCount(r.p)} digits, q: ${digitCount(r.q)} digits]`;
};

// Exact decimal expansion truncated to `digits` places (no rounding errors)
export const toDecimal = (r, digits = 20) => {
  if (r.sign === 0) return "0." + "0".repeat(digits);
  const scale = 10n ** BigInt(2 * digits);
  const x = isqrt((r.p * scale) / r.q).toString().padStart(digits + 1, "0");
  const intPart = x.slice(0, x.length - digits);
  const fracPart = x.slice(x.length - digits);
  return signPrefix(r) + intPart + "." + fracPart;
};

export const toNumber = (r) => parseFloat(toDecimal(r, 25));

// log10 of a positive BigInt from its leading 17 digits (no overflow for huge n)
const log10Big = (n) => {
  const s = n.toString();
  const head = s.slice(0, 17);
  return Math.log10(Number(head)) + (s.length - head.length);
};

// sign * sqrt(p/q) as a float, keeping relative precision even for tiny values
// (toNumber truncates at 25 decimals, so values below 1e-25 would become 0)
export const approxNumber = (r) =>
  r.sign === 0 ? 0 : r.sign * 10 ** ((log10Big(r.p) - log10Big(r.q)) / 2);

// First `digits` significant digits, truncated, as { mantissa, exponent }:
// 3.3167e-36 -> { mantissa: "3.3167", exponent: -36 }. Only for nonzero |value| <= 1.
const significantDigits = (r, digits) => {
  // The estimate from log10 can be off by one next to a power of ten
  for (let e = Math.floor((log10Big(r.p) - log10Big(r.q)) / 2) - 1; ; e++) {
    const places = digits - 1 - e;
    const x = isqrt((r.p * 10n ** BigInt(2 * places)) / r.q).toString();
    if (x.length === digits) return { mantissa: digits === 1 ? x : `${x[0]}.${x.slice(1)}`, exponent: e };
  }
};

// The decimal to show for `digits` places. A nonzero value whose shown places would
// all be 0 switches to scientific form, so it can never be mistaken for a zero.
export const decimalForm = (r, digits = 20) => {
  const text = toDecimal(r, digits);
  if (r.sign === 0 || /[1-9]/.test(text)) return { text, firstPlace: null };
  const { mantissa, exponent } = significantDigits(r, digits);
  return { text: `${signPrefix(r)}${mantissa}e${exponent}`, firstPlace: -exponent };
};

// ---------------------------------------------------------------------------
// LaTeX
// style "frac":   -\sqrt{\frac{2}{3}}
// style "inline": -\sqrt{2/3}
// ---------------------------------------------------------------------------

const texFraction = (num, den, style) =>
  style === "inline" ? `${num}/${den}` : `\\frac{${num}}{${den}}`;

export const toLatex = (r, style = "frac") => {
  if (r.sign === 0) return "0";
  const s = signPrefix(r);
  const root = rationalRoot(r);
  if (root) return s + (root.sq === 1n ? `${root.sp}` : texFraction(root.sp, root.sq, style));
  if (r.q === 1n) return `${s}\\sqrt{${r.p}}`;
  return `${s}\\sqrt{${texFraction(r.p, r.q, style)}}`;
};

// True when p or q is too long to show inline
export const isHuge = (r, maxDigits = 60) =>
  digitCount(r.p) + digitCount(r.q) > maxDigits;

// Spin value as LaTeX: 3 -> \tfrac{3}{2}, -1 -> {-\tfrac{1}{2}}, 4 -> 2.
// Negatives are braced so TeX spaces the minus as a sign, not as subtraction.
export const spinLatex = (t) => {
  const body = t % 2 === 0 ? String(Math.abs(t) / 2) : `\\tfrac{${Math.abs(t)}}{2}`;
  return t < 0 ? `{-${body}}` : body;
};

// <j1 m1, j2 m2 | J M> with numbers, t = [tj1, tm1, tj2, tm2, tJ, tM]
export const braketLatex = ([tj1, tm1, tj2, tm2, tJ, tM]) => {
  const [a, b, c, d, e, f] = [tj1, tm1, tj2, tm2, tJ, tM].map(spinLatex);
  return `\\langle ${a}\\;${b},\\;${c}\\;${d} \\,|\\, ${e}\\;${f} \\rangle`;
};

// (j1 j2 j3; m1 m2 m3) with numbers, t = [tj1, tj2, tj3, tm1, tm2, tm3].
// The extra row gap keeps stacked fractions like 3/2 over 3/2 from touching.
export const threeJSymbolLatex = (t) => {
  const [a, b, c, x, y, z] = t.map(spinLatex);
  return `\\begin{pmatrix} ${a} & ${b} & ${c} \\\\[0.3em] ${x} & ${y} & ${z} \\end{pmatrix}`;
};

// Spin value for plain text with a real minus sign: -1 -> "−1/2"
export const spinText = (t) => {
  const abs = Math.abs(t);
  const body = abs % 2 === 0 ? String(abs / 2) : `${abs}/2`;
  return (t < 0 ? "−" : "") + body;
};
