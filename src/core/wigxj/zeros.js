// Trivial zeros of the 3j symbol (j1 j2 j3; m1 m2 m3), doubled arguments,
// checked before any work. Each rule returns a readable reason or null.

const J_NAMES = ["j₁", "j₂", "j₃"];
const M_NAMES = ["m₁", "m₂", "m₃"];

const half = (t) => {
  const abs = Math.abs(t);
  return (t < 0 ? "−" : "") + (abs % 2 === 0 ? String(abs / 2) : `${abs}/2`);
};

const reason = (rule, title, detail, fields) => ({ rule, title, detail, fields });

const negativeJ = (tj) => {
  const i = tj.findIndex((t) => t < 0);
  return i < 0 ? null : reason("negative-j", "Negative angular momentum", `${J_NAMES[i]} = ${half(tj[i])} must be ≥ 0.`, [`j${i + 1}`]);
};

const mixedParity = (tj, tm) => {
  const i = tj.findIndex((t, k) => (t + tm[k]) % 2 !== 0);
  return i < 0 ? null : reason("parity", `${J_NAMES[i]} and ${M_NAMES[i]} do not match`,
    `${J_NAMES[i]} − ${M_NAMES[i]} must be an integer: both integers or both half-integers.`, [`j${i + 1}`, `m${i + 1}`]);
};

const mOutOfRange = (tj, tm) => {
  const i = tm.findIndex((t, k) => Math.abs(t) > tj[k]);
  return i < 0 ? null : reason("m-range", `${M_NAMES[i]} out of range`,
    `|${M_NAMES[i]}| = ${half(Math.abs(tm[i]))} exceeds ${J_NAMES[i]} = ${half(tj[i])}.`, [`m${i + 1}`]);
};

const mSum = (tm) =>
  tm[0] + tm[1] + tm[2] === 0 ? null : reason("m-sum", "m₁ + m₂ + m₃ ≠ 0",
    `The projections must cancel: m₁ + m₂ + m₃ = ${half(tm[0] + tm[1] + tm[2])}.`, ["m1", "m2", "m3"]);

const nonIntegerSum = (tj) =>
  (tj[0] + tj[1] + tj[2]) % 2 === 0 ? null : reason("j-sum", "j₁ + j₂ + j₃ is not an integer",
    `j₁ + j₂ + j₃ = ${half(tj[0] + tj[1] + tj[2])} must be an integer.`, ["j1", "j2", "j3"]);

const triangle = ([a, b, c]) =>
  c >= Math.abs(a - b) && c <= a + b ? null : reason("triangle", "Triangle rule violated",
    `Need |j₁ − j₂| ≤ j₃ ≤ j₁ + j₂. Here |j₁ − j₂| = ${half(Math.abs(a - b))}, j₁ + j₂ = ${half(a + b)}, j₃ = ${half(c)}.`,
    ["j1", "j2", "j3"]);

// t = [tj1, tj2, tj3, tm1, tm2, tm3]. Returns null when the symbol is not trivially zero.
// Once each j - m is an integer, a half-integer j1 + j2 + j3 also forces m1 + m2 + m3 != 0,
// so the j-sum rule is checked first to report the more specific reason.
export const trivialZero = (t) => {
  if (!t.every(Number.isInteger)) return reason("non-integer", "Invalid input", "All values must be integers or half-integers.", []);
  const tj = t.slice(0, 3), tm = t.slice(3);
  return negativeJ(tj) ?? mixedParity(tj, tm) ?? mOutOfRange(tj, tm) ?? nonIntegerSum(tj) ?? mSum(tm) ?? triangle(tj);
};

// Why a symbol that passed trivialZero still came out zero
export const accidentalZero = ([tj1, tj2, tj3, tm1, tm2, tm3]) =>
  tm1 === 0 && tm2 === 0 && tm3 === 0 && ((tj1 + tj2 + tj3) / 2) % 2 === 1
    ? reason("parity-zero", "Parity rule (all projections zero)",
      "The rules hold, but (j₁ j₂ j₃; 0 0 0) = 0 whenever j₁ + j₂ + j₃ is odd: the Racah sum cancels exactly.", [])
    : reason("accidental", "Accidental zero", "The rules hold, but the terms of the Racah sum cancel exactly.", []);
