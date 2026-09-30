// Timing of the reference method (cgExact: BigInt factorials) against the
// prime-factorisation method (cgjjExact), on the same random CG coefficients
// <j m1 j m2 | j M>. Used by scripts/bench.js and the precision lab.

import { cgExact } from "./cg.js";
import { cgjjExact, wigTableInit, tableBytes } from "./wigxj/api.js";
import { toSignPQ } from "./wigxj/result.js";
import { seededRandom, randomM } from "./random.js";

export const BENCH_JS = [50, 100, 200, 500, 1000, 2000];

const now = () => globalThis.performance.now();

// Random <j m1 j m2 | j M> with |M| <= j, doubled arguments
const randomCase = (rand, j) => {
  const tj = 2 * j;
  for (;;) {
    const tm1 = randomM(rand, tj), tm2 = randomM(rand, tj);
    if (Math.abs(tm1 + tm2) <= tj) return [tj, tm1, tj, tm2, tj, tm1 + tm2];
  }
};

const MIN_SAMPLES = 5;

// Run fn over cases until minMs has passed (and at least MIN_SAMPLES calls);
// returns [microseconds per call, results]
const timeCalls = (fn, cases, minMs) => {
  const results = [];
  const start = now();
  for (const t of cases) {
    results.push(fn(...t));
    if (now() - start >= minMs && results.length >= MIN_SAMPLES) break;
  }
  return [(1000 * (now() - start)) / results.length, results];
};

const sameAsOld = (newResult, oldResult) => {
  const a = toSignPQ(newResult);
  return a.sign === oldResult.sign && a.p === oldResult.p && a.q === oldResult.q;
};

// One row of the benchmark. The factorial caches of both methods are warmed first,
// and the new method's table build is timed separately.
export const benchmarkRow = (j, { minMs = 300, maxSamples = 200, seed = 1 } = {}) => {
  const rand = seededRandom(seed + j);
  const cases = Array.from({ length: maxSamples }, () => randomCase(rand, j));
  const tableStart = now();
  wigTableInit(2 * j);
  const tableMs = now() - tableStart;
  cgExact(...cases[0]); // warm the reference factorial cache
  const [oldUs, oldResults] = timeCalls(cgExact, cases, minMs);
  const [newUs] = timeCalls(cgjjExact, cases.slice(0, oldResults.length), Infinity);
  const agree = oldResults.every((r, i) => sameAsOld(cgjjExact(...cases[i]), r));
  return { j, samples: oldResults.length, oldUs, newUs, speedup: oldUs / newUs, tableMs, tableBytes: tableBytes(), agree };
};

export const benchmarkSeries = (js, options, onProgress = () => {}) =>
  js.map((j, index) => {
    const row = benchmarkRow(j, options);
    onProgress(index + 1, js.length, row);
    return row;
  });
