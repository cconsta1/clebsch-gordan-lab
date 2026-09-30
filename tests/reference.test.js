// Proves the port gives results identical to reference/cg.js (bit for bit).

import { describe, it, expect } from "vitest";
import { cgExact, cgFloat } from "../src/core/cg.js";
import { formatExact, toDecimal } from "../src/core/format.js";
import { parseSpin, selectionRule, mPairs } from "../src/core/spin.js";
import { exchangePhase } from "../src/core/coupling.js";
import { loadReference } from "./helpers/reference.js";

const ref = loadReference();

const MAX_T = 8;
const PRECISION_JS = [1, 5, 10, 20, 30, 40, 50, 60, 80, 100, 150, 200, 300, 500];

// Every (tj1, tm1, tj2, tm2, tJ, tM) with valid m's, including ones that fail
// the triangle or m-sum rules, so zero results are compared too.
const gridCases = () => {
  const out = [];
  for (let tj1 = 0; tj1 <= MAX_T; tj1++)
    for (let tj2 = 0; tj2 <= MAX_T; tj2++)
      for (let tJ = 0; tJ <= tj1 + tj2 + 2; tJ++)
        for (let tM = -tJ; tM <= tJ; tM += 2)
          for (const [tm1, tm2] of mPairs(tj1, tj2, tM)) out.push([tj1, tm1, tj2, tm2, tJ, tM]);
  return out;
};

const precisionCases = () =>
  PRECISION_JS.map((j) => [2 * j, 2 * Math.floor(j / 2), 2 * j, -2 * Math.floor(j / 2), 2 * j, 0]);

const sameResult = (a, b) => a.sign === b.sign && a.p === b.p && a.q === b.q;

const mismatches = (cases, fn) => cases.filter((t) => !fn(t)).map((t) => t.join(" "));

describe("port matches reference/cg.js", () => {
  it("cgExact is identical on the j <= 4 grid", () => {
    const bad = mismatches(gridCases(), (t) => sameResult(cgExact(...t), ref.cgExact(...t)));
    expect(bad).toEqual([]);
  });

  it("cgExact is identical on the precision-demo cases up to j = 500", () => {
    const bad = mismatches(precisionCases(), (t) => sameResult(cgExact(...t), ref.cgExact(...t)));
    expect(bad).toEqual([]);
  });

  it("cgFloat is bit-identical on both case sets", () => {
    const cases = [...gridCases(), ...precisionCases()];
    const bad = mismatches(cases, (t) => Object.is(cgFloat(...t), ref.cgFloat(...t)));
    expect(bad).toEqual([]);
  });

  it("selectionRule gives the same reason, including invalid inputs", () => {
    const extra = [[-2, 0, 1, 1, 1, 1], [1, 3, 1, 1, 2, 4], [1, 1, 1, 1, 2, 0], [2, 0, 2, 0, 6, 0], [1.5, 1, 1, 1, 1, 1]];
    const bad = mismatches([...gridCases(), ...extra], (t) => selectionRule(...t) === ref.selectionRule(...t));
    expect(bad).toEqual([]);
  });

  it("formatExact and toDecimal are identical", () => {
    const bad = mismatches([...gridCases(), ...precisionCases()], (t) => {
      const r = cgExact(...t);
      return formatExact(r) === ref.formatExact(r) && toDecimal(r, 30) === ref.toDecimal(r, 30);
    });
    expect(bad).toEqual([]);
  });

  it("parseSpin behaves identically, quirks included", () => {
    const inputs = ["3/2", "-1/2", "2", "1.5", " 7/2 ", "", "1/2/3", "1e1", "+3", "4/1"];
    for (const s of inputs) expect(parseSpin(s)).toBe(ref.parseSpin(s));
    for (const s of ["3/4", "abc", "1.25"]) {
      expect(() => parseSpin(s)).toThrow();
      expect(() => ref.parseSpin(s)).toThrow();
    }
  });

  it("exchangePhase is identical for j <= 15/2", () => {
    for (let tj = 0; tj <= 15; tj++)
      for (let tJ = 0; tJ <= 2 * tj; tJ += 2) expect(exchangePhase(tj, tJ)).toBe(ref.exchangePhase(tj, tJ));
  });
});
