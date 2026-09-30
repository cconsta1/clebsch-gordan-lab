// Two identical particles in the same shell. Ported from reference/cg.js, section 7.
// The demos return data instead of printing it.

import { cgExact, sameExact, negate } from "./cg.js";
import { mPairs } from "./spin.js";

export const SPECTROSCOPIC_LETTERS = "SPDFGHIKLMNOQ";
export const ORBITAL_LETTERS = "spdfghi";

// Symmetry of one coefficient under m1 <-> m2: +1, -1, or 0 (neither)
const pairSymmetry = (tj, tm1, tm2, tJ, tM) => {
  const x = cgExact(tj, tm1, tj, tm2, tJ, tM);
  if (x.sign === 0) return null; // no information
  const y = cgExact(tj, tm2, tj, tm1, tJ, tM);
  return sameExact(x, y) ? 1 : sameExact(x, negate(y)) ? -1 : 0;
};

// Exchange phase of the coupled two-particle state |j j; J M>, computed
// directly from the CG coefficients (not from the known formula).
// Returns +1 (symmetric) or -1 (antisymmetric) under m1 <-> m2.
export const exchangePhase = (tj, tJ) => {
  let phase = 0;
  for (let tM = -tJ; tM <= tJ; tM += 2) {
    for (const [tm1, tm2] of mPairs(tj, tj, tM)) {
      const p = pairSymmetry(tj, tm1, tm2, tJ, tM);
      if (p === null) continue;
      if (p === 0 || (phase !== 0 && p !== phase)) throw new Error("no definite symmetry");
      phase = p;
    }
  }
  return phase;
};

// Exchange phase of the two spin-1/2 (or isospin-1/2) state with total S: tS = 0 or 2
const halfHalfPhase = (tS) => exchangePhase(1, tS);

// Two nucleons in the same j-shell, |j^2; J, T>.
// Total state (jj part) x (isospin part) must be antisymmetric.
export const twoNucleonStates = (tj, onProgress = () => {}) => {
  const isospinPhase = { 0: halfHalfPhase(0), 1: halfHalfPhase(2) };
  const rows = [];
  const total = tj + 1;
  for (let tJ = 0; tJ <= 2 * tj; tJ += 2) {
    const phase = exchangePhase(tj, tJ);
    rows.push({
      J: tJ / 2,
      phase,
      allowedT0: phase * isospinPhase[0] === -1,
      allowedT1: phase * isospinPhase[1] === -1,
    });
    onProgress(rows.length, total);
  }
  const allowedJ = (key) => rows.filter((row) => row[key]).map((row) => row.J);
  return { tj, isospinPhase, rows, T1: allowedJ("allowedT1"), T0: allowedJ("allowedT0") };
};

export const termLabel = (L, S) => `${2 * S + 1}${SPECTROSCOPIC_LETTERS[L]}`;

// Two equivalent electrons (same n, l): LS coupling, spatial x spin antisymmetric
export const twoElectronTerms = (l, onProgress = () => {}) => {
  const tl = 2 * l;
  const spinPhase = { 0: halfHalfPhase(0), 1: halfHalfPhase(2) };
  const rows = [];
  for (let tL = 0; tL <= 2 * tl; tL += 2) {
    const phase = exchangePhase(tl, tL);
    const allowedS = [0, 1].filter((S) => phase * spinPhase[S] === -1);
    rows.push({ L: tL / 2, phase, allowedS, labels: allowedS.map((S) => termLabel(tL / 2, S)) });
    onProgress(rows.length, 2 * l + 1);
  }
  return { l, orbital: ORBITAL_LETTERS[l], spinPhase, rows, terms: rows.flatMap((row) => row.labels) };
};
