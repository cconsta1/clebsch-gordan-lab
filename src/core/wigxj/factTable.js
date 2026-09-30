// Table of n! as prime-exponent tuples, like wig_table_init in the paper (Sec. IV).
//
// Layout is jagged: the row for n! only has entries for the primes <= n, so all
// rows live back to back in one Int32Array and row n is data[offsets[n] .. offsets[n+1]).
// New primes always come last, so growing the table only appends rows.
// Each row is built from the previous one: n! = (n-1)! * n.

import { sievePrimes } from "./primes.js";
import { factoriseRange } from "./factorise.js";

export const WARN_BYTES = 64 * 1024 * 1024;

// Number of primes <= n for every n in 0..limit
const primeCounts = (primes, limit) => {
  const counts = new Int32Array(limit + 1);
  let next = 0;
  for (let n = 0; n <= limit; n++) {
    while (next < primes.length && primes[next] <= n) next++;
    counts[n] = next;
  }
  return counts;
};

// Copy rows from..to into a larger array: row n = row (n-1) + factors of n
const appendRows = (old, from, to, counts, factors) => {
  const offsets = [...old.offsets];
  for (let n = from; n <= to; n++) offsets.push(offsets[n] + counts[n]);
  const data = new Int32Array(offsets[to + 1]);
  data.set(old.data);
  for (let n = from; n <= to; n++) {
    data.copyWithin(offsets[n], offsets[n - 1], offsets[n]); // shorter previous row; new primes start at 0
    const list = factors[n];
    for (let i = 0; i < list.length; i += 2) data[offsets[n] + list[i]] += list[i + 1];
  }
  return { offsets, data };
};

export const createFactTable = ({ warnBytes = WARN_BYTES, onWarn = console.warn } = {}) => {
  let limit = 1; // rows exist for 0! and 1!
  let primes = [];
  let counts = new Int32Array([0, 0]);
  let factors = [[], []]; // sparse factorisation of each integer 0..limit
  let rows = { offsets: [0, 0, 0], data: new Int32Array(0) };
  let warned = false;

  const bytes = () => rows.data.byteLength + 8 * rows.offsets.length;

  const warnIfLarge = () => {
    if (warned || bytes() < warnBytes) return;
    warned = true;
    onWarn(`wigxj: factorial table uses ${(bytes() / 1e6).toFixed(1)} MB (n! up to ${limit}!)`);
  };

  // Make sure n! is available for every n <= maxN
  const ensure = (maxN) => {
    if (!Number.isInteger(maxN)) throw new RangeError(`factorial table size must be an integer, got ${maxN}`);
    if (maxN <= limit) return;
    primes = sievePrimes(maxN);
    counts = primeCounts(primes, maxN);
    factors = factors.concat(factoriseRange(primes, limit + 1, maxN));
    rows = appendRows(rows, limit + 1, maxN, counts, factors);
    limit = maxN;
    warnIfLarge();
  };

  // tuple += sign * exponents of n!
  const addFactorial = (tuple, n, sign) => {
    const { offsets, data } = rows;
    for (let i = offsets[n], j = 0; i < offsets[n + 1]; i++, j++) tuple[j] += sign * data[i];
  };

  // tuple += sign * exponents of the integer n
  const addInteger = (tuple, n, sign) => {
    const list = factors[n];
    for (let i = 0; i < list.length; i += 2) tuple[list[i]] += sign * list[i + 1];
  };

  return {
    ensure,
    addFactorial,
    addInteger,
    bytes,
    limit: () => limit,
    primes: () => primes,
    primeCount: (n) => counts[n],
    factorialRow: (n) => rows.data.slice(rows.offsets[n], rows.offsets[n + 1]),
  };
};

// Bytes the jagged table needs for n! up to maxN, without building it
export const estimateTableBytes = (maxN) => {
  const counts = primeCounts(sievePrimes(maxN), maxN);
  let total = 0;
  for (let n = 0; n <= maxN; n++) total += counts[n];
  return 4 * total + 8 * (maxN + 2);
};
