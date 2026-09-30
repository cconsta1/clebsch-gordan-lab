// Exact result W = n * sqrt(s) / q (paper Eq. 1) with BigInt n (signed),
// s (square-free, >= 1) and q (> 0), and gcd(n, q) = 1.
// With those rules the representation is unique, so results compare with ===.

import { gcd } from "../bigint.js";
import { toDecimal as signPQToDecimal } from "../format.js";

export const ZERO_RESULT = Object.freeze({ n: 0n, s: 1n, q: 1n });

export const makeResult = (n, s, q) => {
  if (n === 0n) return ZERO_RESULT;
  const g = gcd(n, q);
  return { n: n / g, s, q: q / g };
};

export const isZero = (r) => r.n === 0n;

export const sameResult = (a, b) => a.n === b.n && a.s === b.s && a.q === b.q;

export const negateResult = (r) => ({ ...r, n: -r.n });

// { sign, p, q } with value sign * sqrt(p / q), reduced: the format of cgExact
export const toSignPQ = ({ n, s, q }) => {
  if (n === 0n) return { sign: 0, p: 0n, q: 1n };
  const p = n * n * s, d = q * q;
  const g = gcd(p, d);
  return { sign: n > 0n ? 1 : -1, p: p / g, q: d / g };
};

// Exact decimal truncated to `digits` places
export const toDecimal = (r, digits = 20) => signPQToDecimal(toSignPQ(r), digits);

const digitCount = (x) => (x < 0n ? -x : x).toString().length;

// True when n, s, q together are too long to show inline
export const isHugeResult = ({ n, s, q }, maxDigits = 60) => digitCount(n) + digitCount(s) + digitCount(q) > maxDigits;

// n sqrt(s) / q in its simplest written form, e.g. -\frac{1}{10}\sqrt{10}, \frac{3}{4}, \sqrt{2}
export const toLatex = ({ n, s, q }) => {
  if (n === 0n) return "0";
  const sign = n < 0n ? "-" : "", absN = n < 0n ? -n : n;
  const coefficient = q === 1n ? `${absN}` : `\\frac{${absN}}{${q}}`;
  if (s === 1n) return sign + coefficient;
  return sign + (absN === 1n && q === 1n ? "" : coefficient) + `\\sqrt{${s}}`;
};

// Same form as plain text: -1/10 √10
export const toText = ({ n, s, q }) => {
  if (n === 0n) return "0";
  const coefficient = q === 1n ? `${n}` : `${n}/${q}`;
  if (s === 1n) return coefficient;
  return (n === 1n && q === 1n ? "" : n === -1n && q === 1n ? "-" : coefficient + " ") + `√${s}`;
};

// ---------------------------------------------------------------------------
// Floating point: only this last step rounds (paper Sec. II).
// Each BigInt becomes mantissa * 2^exponent with a correctly rounded mantissa,
// so Number(hugeBigInt) never overflows to Infinity.
// ---------------------------------------------------------------------------

// Number of bits of x > 0: 4 per hex digit, minus the leading zeros of the first digit
const bitLength = (x) => {
  const hex = x.toString(16);
  return 4 * (hex.length - 1) + (32 - Math.clz32(parseInt(hex[0], 16)));
};

// x > 0 -> [mantissa, exponent] with x ≈ mantissa * 2^exponent (one rounding)
const splitBig = (x) => {
  const shift = bitLength(x) - 64;
  if (shift <= 0) return [Number(x), 0];
  let top = x >> BigInt(shift);
  if (top << BigInt(shift) !== x) top |= 1n; // sticky bit: prevents a second rounding
  return [Number(top), shift];
};

// x * 2^e without overflowing Math.pow for large |e|
const scaleByPowerOfTwo = (x, e) => {
  let value = x;
  for (let rest = e; rest !== 0; ) {
    const step = Math.max(-1000, Math.min(1000, rest));
    value *= 2 ** step;
    rest -= step;
  }
  return value;
};

// Six roundings in total: three conversions, one sqrt, one multiply, one divide
export const toDouble = ({ n, s, q }) => {
  if (n === 0n) return 0;
  const [mn, en] = splitBig(n < 0n ? -n : n);
  const [ms, es] = splitBig(s);
  const [mq, eq] = splitBig(q);
  const evenShift = es % 2; // make the exponent under the root even (exact: times 2)
  const value = (mn * Math.sqrt(ms * 2 ** evenShift)) / mq;
  return (n < 0n ? -1 : 1) * scaleByPowerOfTwo(value, en + (es - evenShift) / 2 - eq);
};
