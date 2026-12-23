// The work the Web Worker does. Pure functions of (payload, progress), so they
// run and test fine in Node too. The worker file only does the messaging.

import { cgExact, cgFloat } from "../core/cg.js";
import { formatExact, decimalForm, toLatex, isHuge } from "../core/format.js";
import { explainZero } from "../core/explain.js";
import { checkFloat } from "../core/floatCheck.js";
import { buildTable, tableToCsv, tableToLatex } from "../core/table.js";
import { precisionSeries } from "../core/precision.js";
import { twoNucleonStates, twoElectronTerms } from "../core/coupling.js";
import { cgjjExact, wig3jjStages } from "../core/wigxj/api.js";
import { trivialZeros } from "../core/wigxj/zeros.js";
import * as W from "../core/wigxj/result.js"; // namespaced: its toLatex/toDecimal work on { n, s, q }
import { benchmarkSeries } from "../core/bench.js";
import { WIGXJ_MAX_J } from "../core/limits.js";

const now = () => globalThis.performance.now();

// Last results are cached so that changing only the digits or exporting
// a table you just built does not recompute everything.
const cache = { coefficient: null, table: null, threej: null };

const cached = (slot, key, compute) => {
  if (cache[slot]?.key !== key) cache[slot] = { key, value: compute() };
  return cache[slot].value;
};

// CG through the prime-factorisation engine, in the { sign, p, q } form of cgExact
const cgViaWigxj = (...t) => W.toSignPQ(cgjjExact(...t));

// The new engine up to WIGXJ_MAX_J (its factorial table stays small), the reference above
const pickEngine = ([tj1, , tj2, , tJ]) =>
  Math.max(tj1, tj2, tJ) <= 2 * WIGXJ_MAX_J
    ? { engine: "prime factorisation", fn: cgViaWigxj }
    : { engine: `BigInt factorials (j > ${WIGXJ_MAX_J})`, fn: cgExact };

const timedExact = (t) => {
  const { engine, fn } = pickEngine(t);
  const start = now();
  const r = fn(...t);
  return { r, ms: now() - start, engine };
};

// payload: { t: [tj1, tm1, tj2, tm2, tJ, tM], digits }
const coefficient = ({ t, digits }) => {
  const { r, ms, engine } = cached("coefficient", t.join(","), () => timedExact(t));
  const float = cgFloat(...t);
  return {
    t,
    r,
    ms,
    engine,
    zero: explainZero(t, r),
    text: formatExact(r),
    latex: { frac: toLatex(r, "frac"), inline: toLatex(r, "inline") },
    huge: isHuge(r),
    decimal: decimalForm(r, digits),
    float,
    floatCheck: checkFloat(float, r),
  };
};

const tableFor = (tj1, tj2, progress) =>
  cached("table", `${tj1},${tj2}`, () => buildTable(tj1, tj2, progress, cgViaWigxj));

// payload: { tj1, tj2 }
const table = ({ tj1, tj2 }, progress) => tableFor(tj1, tj2, progress);

// payload: { tj1, tj2, format: "csv" | "latex", style, digits }
const tableExport = ({ tj1, tj2, format, style, digits }, progress) => {
  const data = tableFor(tj1, tj2, progress);
  return format === "csv" ? tableToCsv(data, digits) : tableToLatex(data, style);
};

// payload: { js: [1, 5, ...] }
const precision = ({ js }, progress) => precisionSeries(js, progress);

// payload: { tj }
const nucleons = ({ tj }, progress) => twoNucleonStates(tj, progress);

// payload: { l }
const electrons = ({ l }, progress) => twoElectronTerms(l, progress);

// ---------------------------------------------------------------------------
// Wigner 3j (prime-factorisation engine)
// ---------------------------------------------------------------------------

const exactForms = (r, digits) => ({
  r,
  huge: W.isHugeResult(r),
  text: W.toText(r),
  latex: { nsq: W.toLatex(r), pq: toLatex(W.toSignPQ(r), "frac") },
  decimal: decimalForm(W.toSignPQ(r), digits),
  double: W.toDouble(r),
});

// Arguments of the CG coefficient equal to a 3j symbol: <j1 m1 j2 m2 | j3 -m3>
const cgArgs = ([tj1, tj2, tj3, tm1, tm2, tm3]) => [tj1, tm1, tj2, tm2, tj3, -tm3];

const matchingCg = (t, digits) => ({ t, ...exactForms(cgjjExact(...t), digits) });

// The 3j symbol from the same naive log-factorial sum as cgFloat
const threeJFloat = (t) => {
  const [tj1, , tj2, , tj3, tM] = cgArgs(t);
  const float = cgFloat(tj1, t[3], tj2, t[4], tj3, tM) / Math.sqrt(tj3 + 1);
  return Math.abs((tj1 - tj2 + tM) / 2) % 2 === 1 && float !== 0 ? -float : float;
};

const zeroReasons = (t, zero) => {
  const broken = trivialZeros(t);
  return broken.length > 0 ? broken : [zero];
};

const timedStages = (t) => {
  const start = now();
  const stages = wig3jjStages(...t);
  return { r: stages.result, zero: stages.zero, ms: now() - start };
};

// payload: { t: [tj1, tj2, tj3, tm1, tm2, tm3], digits }
const threej = ({ t, digits }) => {
  const { r, zero, ms } = cached("threej", t.join(","), () => timedStages(t));
  const float = threeJFloat(t);
  return {
    t,
    ms,
    engine: "prime factorisation",
    zero: zero && { ...zero, reasons: zeroReasons(t, zero) },
    ...exactForms(r, digits),
    float,
    floatCheck: checkFloat(float, W.toSignPQ(r)),
    cg: matchingCg(cgArgs(t), digits),
  };
};

// payload: { js, minMs, maxSamples }; one progress item per j
const benchmark = ({ js, minMs, maxSamples }, progress) => benchmarkSeries(js, { minMs, maxSamples }, progress);

export const JOBS = { coefficient, table, tableExport, precision, nucleons, electrons, threej, benchmark };

export const runJob = (type, payload, progress = () => {}) => {
  const job = JOBS[type];
  if (!job) throw new Error(`unknown job type: ${type}`);
  return job(payload, progress);
};
