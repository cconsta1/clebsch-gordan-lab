// The alternating Racah sum with common-factor extraction (Johansson & Forssén,
// Sec. II and Table I). Generic: a spec lists factorial arguments of the form
// base + dir * k (dir = +1 or -1) for the numerator and the denominator:
//
//   sum_{k=kmin}^{kmax} (-1)^k  prod numerator(k)! / prod denominator(k)!
//
// Stages (all returned, so each one can be inspected in tests):
//   tuples   exponent tuple of each term (numerator minus denominator)
//   common   per-prime minimum over all terms (contains the LCD)
//   reduced  each tuple minus the common factor: non-negative, a pure integer
//   integers the reduced terms as signed BigInts
//   sum      their exact sum

import { subtract, minInto, productOfPowers, positivePart } from "./pexp.js";

const argAt = ({ base, dir }, k) => base + dir * k;

const firstTermTuple = (table, spec, length) => {
  const tuple = new Int32Array(length);
  for (const arg of spec.numerator) table.addFactorial(tuple, argAt(arg, spec.kmin), +1);
  for (const arg of spec.denominator) table.addFactorial(tuple, argAt(arg, spec.kmin), -1);
  return tuple;
};

// One factorial moves from k to k+1. Its argument a changes by one step:
// (a+1)! = a! * (a+1) and (a-1)! = a! / a, so only one integer's factors change.
const stepFactorial = (table, tuple, a, dir, sign) => {
  if (dir > 0) table.addInteger(tuple, a + 1, sign);
  else table.addInteger(tuple, a, -sign);
};

// Tuple of term k+1 from the tuple of term k
const nextTermTuple = (table, spec, previous, k) => {
  const tuple = previous.slice();
  for (const arg of spec.numerator) stepFactorial(table, tuple, argAt(arg, k), arg.dir, +1);
  for (const arg of spec.denominator) stepFactorial(table, tuple, argAt(arg, k), arg.dir, -1);
  return tuple;
};

export const termTuples = (table, spec, length) => {
  const tuples = [firstTermTuple(table, spec, length)];
  for (let k = spec.kmin; k < spec.kmax; k++) tuples.push(nextTermTuple(table, spec, tuples.at(-1), k));
  return tuples;
};

export const commonFactor = (tuples) => tuples.reduce((common, t) => minInto(common, t), tuples[0].slice());

const termSign = (k) => (k % 2 === 0 ? 1n : -1n);

export const alternatingSum = (table, spec, length) => {
  const tuples = termTuples(table, spec, length);
  const common = commonFactor(tuples);
  const reduced = tuples.map((t) => subtract(t, common));
  const primes = table.primes();
  const integers = reduced.map((t, i) => termSign(spec.kmin + i) * productOfPowers(t, primes, positivePart));
  const sum = integers.reduce((acc, x) => acc + x, 0n);
  return { tuples, common, reduced, integers, sum };
};

// Largest factorial argument the spec reaches (for sizing the table)
export const largestArgument = (spec) =>
  Math.max(0, ...[...spec.numerator, ...spec.denominator].flatMap((a) => [argAt(a, spec.kmin), argAt(a, spec.kmax)]));
