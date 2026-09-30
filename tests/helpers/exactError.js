// Relative error of a double against an exact { sign, p, q } value (sign * sqrt(p/q)),
// computed with BigInt so the check itself adds no rounding error.

import { isqrt } from "../../src/core/bigint.js";

// |d| * 10^digits as a BigInt (floor), from the exact bits of the double
const scaledDouble = (d, scale) => {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, Math.abs(d));
  const bits = view.getBigUint64(0);
  const biased = Number((bits >> 52n) & 0x7ffn);
  const fraction = bits & ((1n << 52n) - 1n);
  const [mantissa, e] = biased === 0 ? [fraction, -1074] : [fraction | (1n << 52n), biased - 1075];
  return e >= 0 ? (mantissa << BigInt(e)) * scale : (mantissa * scale) >> BigInt(-e);
};

// Relative error as a Number, resolved to about 1e-30
export const relativeError = (d, exact) => {
  if (exact.sign === 0) return d === 0 ? 0 : Infinity;
  if (Math.sign(d) !== exact.sign) return Infinity;
  const digits = 40 + Math.max(0, Math.ceil(-Math.log10(Math.abs(d))));
  const scale = 10n ** BigInt(digits);
  const x = isqrt((exact.p * scale * scale) / exact.q);
  const diff = scaledDouble(d, scale) - x;
  return Number(((diff < 0n ? -diff : diff) * 10n ** 30n) / x) / 1e30;
};

// The paper's bound: six roundings of half an ulp each
export const SIX_EPSILON = 6 * 2 ** -53; // 6.66e-16
