// Float vs exact as j grows, for <j m j -m | j 0> with m = floor(j/2).
// Reproduces precisionDemo() from reference/cg.js, returning data rows.

import { cgExact, cgFloat } from "./cg.js";
import { toDecimal, toNumber } from "./format.js";

export const PRECISION_JS = [1, 5, 10, 20, 30, 40, 50, 60, 80, 100, 150, 200, 300, 500];

const now = () => globalThis.performance.now();

// Doubled quantum numbers of the demo coefficient for integer j
export const precisionCase = (j) => {
  const tj = 2 * j, tm = 2 * Math.floor(j / 2);
  return [tj, tm, tj, -tm, tj, 0];
};

export const precisionRow = (j) => {
  const t = precisionCase(j);
  const start = now();
  const exact = cgExact(...t);
  const ms = now() - start;
  const exactNumber = toNumber(exact);
  const float = cgFloat(...t);
  return {
    j,
    m: t[1] / 2,
    exactDecimal: toDecimal(exact, 20),
    exactNumber,
    float,
    absError: Math.abs(float - exactNumber),
    ms,
  };
};

export const precisionSeries = (js, onProgress = () => {}) =>
  js.map((j, index) => {
    const row = precisionRow(j);
    onProgress(index + 1, js.length, row);
    return row;
  });

// Sorted union of the default j list and user extras, without duplicates
export const mergeJs = (base, extra) => [...new Set([...base, ...extra])].sort((a, b) => a - b);
