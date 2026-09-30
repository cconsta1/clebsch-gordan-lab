// Port of runTests() from reference/cg.js.
// Each section loops over every case, collects failure labels, and expects none,
// so a failure message names the exact quantum numbers that broke.

import { describe, it, expect } from "vitest";
import { cg, cgExact, cgFloat, sameExact, negate } from "../src/core/cg.js";
import { formatExact, toNumber } from "../src/core/format.js";
import { gcd, isqrt } from "../src/core/bigint.js";
import { mPairs } from "../src/core/spin.js";

// (a) Textbook table values: [j1, m1, j2, m2, J, M, expected]
const TEXTBOOK = [
  ["1/2", "1/2", "1/2", "-1/2", 1, 0, "√(1/2)"],
  ["1/2", "-1/2", "1/2", "1/2", 1, 0, "√(1/2)"],
  ["1/2", "1/2", "1/2", "-1/2", 0, 0, "√(1/2)"],
  ["1/2", "-1/2", "1/2", "1/2", 0, 0, "-√(1/2)"],
  ["1/2", "1/2", "1/2", "1/2", 1, 1, "1"],
  [1, 1, 1, -1, 0, 0, "√(1/3)"],
  [1, 0, 1, 0, 0, 0, "-√(1/3)"],
  [1, 1, 1, -1, 1, 0, "√(1/2)"],
  [1, 0, 1, 0, 1, 0, "0"],
  [1, 1, 1, -1, 2, 0, "√(1/6)"],
  [1, 0, 1, 0, 2, 0, "√(2/3)"],
  [1, 1, "1/2", "-1/2", "3/2", "1/2", "√(1/3)"],
  [1, 0, "1/2", "1/2", "3/2", "1/2", "√(2/3)"],
  [1, 1, "1/2", "-1/2", "1/2", "1/2", "√(2/3)"],
  [1, 0, "1/2", "1/2", "1/2", "1/2", "-√(1/3)"],
  [2, 1, 1, -1, 1, 0, "√(3/10)"],
  [2, 0, 1, 0, 1, 0, "-√(2/5)"],
];

const MAX_T = 8; // j up to 4, same as the reference

// Every (tj1, tj2, tJ, tM) with tj1, tj2 <= MAX_T
const allBlocks = () => {
  const out = [];
  for (let tj1 = 0; tj1 <= MAX_T; tj1++)
    for (let tj2 = 0; tj2 <= MAX_T; tj2++)
      for (let tJ = Math.abs(tj1 - tj2); tJ <= tj1 + tj2; tJ += 2)
        for (let tM = -tJ; tM <= tJ; tM += 2) out.push([tj1, tj2, tJ, tM]);
  return out;
};

// Every allowed (tj1, tm1, tj2, tm2, tJ, tM)
const allCases = () =>
  allBlocks().flatMap(([tj1, tj2, tJ, tM]) =>
    mPairs(tj1, tj2, tM).map(([tm1, tm2]) => [tj1, tm1, tj2, tm2, tJ, tM]));

// (-1)^(j1 + j2 - J)
const symmetryPhase = (tj1, tj2, tJ) => (((tj1 + tj2 - tJ) / 2) % 2 === 0 ? 1 : -1);

const withPhase = (r, phase) => (phase === 1 ? r : negate(r));

const collectFailures = (cases, isOk) => cases.filter((c) => !isOk(c)).map((c) => c.join(" "));

// Sum over m1 of CG^2 as an exact reduced fraction [num, den]
const sumOfSquares = (tj1, tj2, tJ, tM) => {
  let num = 0n, den = 1n;
  for (const [tm1, tm2] of mPairs(tj1, tj2, tM)) {
    const r = cgExact(tj1, tm1, tj2, tm2, tJ, tM);
    if (r.sign === 0) continue;
    num = num * r.q + r.p * den;
    den = den * r.q;
    const g = gcd(num, den);
    num /= g;
    den /= g;
  }
  return [num, den];
};

// Fixed point value of a coefficient, scaled by 10^P
const fixedPoint = (r, scale) => BigInt(r.sign) * isqrt((r.p * scale) / r.q);

// Sum over m1 of CG(J) * CG(J') in fixed point with P digits
const overlap = (tj1, tj2, tJ, tJp, tM, P) => {
  const scale = 10n ** BigInt(2 * P);
  let s = 0n;
  for (const [tm1, tm2] of mPairs(tj1, tj2, tM)) {
    const x = cgExact(tj1, tm1, tj2, tm2, tJ, tM);
    const y = cgExact(tj1, tm1, tj2, tm2, tJp, tM);
    if (x.sign === 0 || y.sign === 0) continue;
    s += fixedPoint(x, scale) * fixedPoint(y, scale);
  }
  return s;
};

// All (tj1, tj2, tJ, tJp, tM) with tJp > tJ and |tM| <= tJp
const orthogonalityCases = () =>
  allBlocks().flatMap(([tj1, tj2, tJ, tM]) => {
    const out = [];
    for (let tJp = tJ + 2; tJp <= tj1 + tj2; tJp += 2)
      if (Math.abs(tM) <= tJp) out.push([tj1, tj2, tJ, tJp, tM]);
    return out;
  });

describe("reference test suite (runTests port)", () => {
  it("(a) matches textbook table values", () => {
    const failures = TEXTBOOK
      .map((row) => ({ row, got: formatExact(cg(...row.slice(0, 6))) }))
      .filter(({ row, got }) => got !== row[6])
      .map(({ row, got }) => `<${row.slice(0, 6).join(" ")}> expected ${row[6]}, got ${got}`);
    expect(failures).toEqual([]);
  });

  it("(b) completeness: sum over m1 of CG^2 = 1 (exact rationals)", () => {
    const failures = collectFailures(allBlocks(), ([tj1, tj2, tJ, tM]) => {
      const [num, den] = sumOfSquares(tj1, tj2, tJ, tM);
      return num === 1n && den === 1n;
    });
    expect(failures).toEqual([]);
  });

  it("(c) exchange symmetry: <j2 m2 j1 m1|JM> = (-1)^(j1+j2-J) <j1 m1 j2 m2|JM>", () => {
    const failures = collectFailures(allCases(), ([tj1, tm1, tj2, tm2, tJ, tM]) => {
      const r = cgExact(tj1, tm1, tj2, tm2, tJ, tM);
      if (r.sign === 0) return true;
      const swapped = cgExact(tj2, tm2, tj1, tm1, tJ, tM);
      return sameExact(swapped, withPhase(r, symmetryPhase(tj1, tj2, tJ)));
    });
    expect(failures).toEqual([]);
  });

  it("(d) reflection: <j1 -m1 j2 -m2|J -M> = (-1)^(j1+j2-J) <j1 m1 j2 m2|JM>", () => {
    const failures = collectFailures(allCases(), ([tj1, tm1, tj2, tm2, tJ, tM]) => {
      const r = cgExact(tj1, tm1, tj2, tm2, tJ, tM);
      if (r.sign === 0) return true;
      const reflected = cgExact(tj1, -tm1, tj2, -tm2, tJ, -tM);
      return sameExact(reflected, withPhase(r, symmetryPhase(tj1, tj2, tJ)));
    });
    expect(failures).toEqual([]);
  });

  it("(e) float version agrees with exact to 1e-12 for small j", () => {
    const failures = collectFailures(allCases(), (t) => {
      const r = cgExact(...t);
      if (r.sign === 0) return true;
      return Math.abs(cgFloat(...t) - toNumber(r)) < 1e-12;
    });
    expect(failures).toEqual([]);
  });

  it("(f) orthogonality between different J (|sum| < 1e-50, 60-digit fixed point)", () => {
    const P = 60;
    const tol = 10n ** BigInt(2 * P - 50);
    const failures = collectFailures(orthogonalityCases(), ([tj1, tj2, tJ, tJp, tM]) => {
      const s = overlap(tj1, tj2, tJ, tJp, tM, P);
      return (s < 0n ? -s : s) < tol;
    });
    expect(failures).toEqual([]);
  });

  it("Condon-Shortley convention: <j1 j1, j2 (J-j1) | J J> > 0 (extra, not in the reference)", () => {
    const failures = collectFailures(allBlocks().filter(([, , tJ, tM]) => tM === tJ), ([tj1, tj2, tJ]) => {
      if (Math.abs(tJ - tj1) > tj2) return true;
      return cgExact(tj1, tj1, tj2, tJ - tj1, tJ, tJ).sign === 1;
    });
    expect(failures).toEqual([]);
  });

  it("covers the same number of cases as the reference", () => {
    // Reference counts: 17 table + completeness per block + 3 checks per nonzero case + orthogonality
    const nonzero = allCases().filter((t) => cgExact(...t).sign !== 0).length;
    const total = TEXTBOOK.length + allBlocks().length + 3 * nonzero + orthogonalityCases().length;
    expect(total).toBe(27881);
  });
});
