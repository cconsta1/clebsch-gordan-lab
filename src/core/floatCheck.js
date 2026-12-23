// How good a double is, measured against an exact { sign, p, q } value. The
// subtraction is done in BigInt with 40 significant digits, so the reported
// error stays right for coefficients far below 1e-25.

import { isqrt } from "./bigint.js";
import { sci } from "./logScale.js";

const GUARD_DIGITS = 40;

const abs = (x) => (x < 0n ? -x : x);

// Finite double -> [m, e] with x = m * 2^e exactly, m a signed BigInt
const splitDouble = (x) => {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, Math.abs(x));
  const bits = view.getBigUint64(0);
  const biased = Number(bits >> 52n);
  const fraction = bits & ((1n << 52n) - 1n);
  const [m, e] = biased === 0 ? [fraction, -1074] : [fraction | (1n << 52n), biased - 1075];
  return [x < 0 ? -m : m, e];
};

const scaleDouble = (x, places) => {
  const [m, e] = splitDouble(x);
  const scaled = m * 10n ** BigInt(places);
  return e >= 0 ? scaled << BigInt(e) : scaled / (1n << BigInt(-e));
};

// n / 10^places, rounded once
const unscale = (n, places) => Number(`${n}e-${places}`);

// Decimal places needed to reach GUARD_DIGITS significant digits of sqrt(p/q)
const placesFor = ({ p, q }) =>
  GUARD_DIGITS + Math.max(0, Math.ceil((q.toString().length - p.toString().length) / 2) + 1);

// { error, correctDigits, wrongSign }. error is |x - exact|; correctDigits counts
// leading digits that agree (0 when the double carries no information).
export const checkFloat = (x, r) => {
  if (!Number.isFinite(x)) return { error: Infinity, correctDigits: 0, wrongSign: false };
  if (r.sign === 0) return { error: Math.abs(x), correctDigits: x === 0 ? Infinity : 0, wrongSign: false };
  const places = placesFor(r);
  const exact = BigInt(r.sign) * isqrt((r.p * 10n ** BigInt(2 * places)) / r.q);
  const diff = abs(scaleDouble(x, places) - exact);
  const error = unscale(diff, places);
  if (diff === 0n) return { error, correctDigits: Infinity, wrongSign: false };
  // Relative error in units of 1e-30, enough to resolve a double's 1e-17
  const relative = unscale((diff * 10n ** 30n) / abs(exact), 30);
  const correctDigits = relative === 0 ? 16 : Math.max(0, Math.min(16, Math.floor(-Math.log10(relative))));
  return { error, correctDigits, wrongSign: x !== 0 && Math.sign(x) !== r.sign };
};

// The verdict in words. failed marks a double that says nothing about the value.
export const describeFloat = (x, { error, correctDigits, wrongSign }) => {
  if (!Number.isFinite(x)) return { failed: true, text: "No value: the terms overflow double precision." };
  if (correctDigits === Infinity) return { failed: false, text: "Equal to the exact value." };
  const size = `Error ${sci(error)}`;
  if (correctDigits === 0) return { failed: true, text: `${size}: no correct digits${wrongSign ? ", wrong sign" : ""}.` };
  return { failed: false, text: `${size}, about ${correctDigits} correct ${correctDigits === 1 ? "digit" : "digits"}.` };
};
