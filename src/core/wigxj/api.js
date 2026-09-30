// Public functions, named after WIGXJPF. All arguments are doubled integers:
// wig3jj(2*j1, 2*j2, 2*j3, 2*m1, 2*m2, 2*m3).
// One shared factorial table grows on demand (or up front with wigTableInit).

import { createFactTable } from "./factTable.js";
import { threeJExact, threeJStages, largestFactorial } from "./threej.js";
import { trivialZero } from "./zeros.js";
import { toDouble, negateResult } from "./result.js";

const table = createFactTable();

// Prepare the table for every 3j symbol with all 2j <= maxTwoJ. The bound
// (3j + 1)! rounds down when 3j is a half-integer (paper Table III).
export const wigTableInit = (maxTwoJ) => table.ensure(Math.floor(largestFactorial([maxTwoJ, maxTwoJ, maxTwoJ])));

export const tableBytes = () => table.bytes();

export const wig3jjExact = (tj1, tj2, tj3, tm1, tm2, tm3) => threeJExact(table, [tj1, tj2, tj3, tm1, tm2, tm3]);

export const wig3jj = (...t) => toDouble(wig3jjExact(...t));

export const wig3jjStages = (...t) => threeJStages(table, t);

export const wig3jjZeroReason = (...t) => trivialZero(t);

// <j1 m1 j2 m2 | J M> = (-1)^(j1-j2+M) sqrt(2J+1) (j1 j2 J; m1 m2 -M).
// The factor 2J+1 goes under the same root, so sqrt(2J+1) stays exact.
export const cgjjExact = (tj1, tm1, tj2, tm2, tJ, tM) => {
  const w = threeJExact(table, [tj1, tj2, tJ, tm1, tm2, -tM], tJ + 1);
  const odd = Math.abs((tj1 - tj2 + tM) / 2) % 2 === 1;
  return odd ? negateResult(w) : w;
};

export const cgjj = (...t) => toDouble(cgjjExact(...t));
