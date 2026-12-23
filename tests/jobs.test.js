import { describe, it, expect } from "vitest";
import { runJob } from "../src/worker/jobs.js";

describe("worker jobs (run directly in Node)", () => {
  it("coefficient returns exact, LaTeX, decimal, float and zero reason", () => {
    const res = runJob("coefficient", { t: [3, 1, 2, 0, 5, 1], digits: 10 });
    expect(res.text).toBe("√(3/5)");
    expect(res.latex).toEqual({ frac: "\\sqrt{\\frac{3}{5}}", inline: "\\sqrt{3/5}" });
    expect(res.decimal).toEqual({ text: "0.7745966692", firstPlace: null });
    expect(res.zero).toBeNull();
    expect(res.floatCheck.error).toBeLessThan(1e-15);
    expect(res.floatCheck.correctDigits).toBeGreaterThanOrEqual(15);
  });

  it("coefficient explains a zero", () => {
    const res = runJob("coefficient", { t: [2, 0, 2, 0, 2, 0], digits: 5 });
    expect(res.zero.rule).toBe("accidental");
  });

  it("table and its exports", () => {
    expect(runJob("table", { tj1: 2, tj2: 1 }).blocks).toHaveLength(4);
    const csv = runJob("tableExport", { tj1: 2, tj2: 1, format: "csv", digits: 5 });
    expect(csv.split("\n")[0]).toMatch(/^j1,m1/);
    const tex = runJob("tableExport", { tj1: 2, tj2: 1, format: "latex", style: "inline" });
    expect(tex).toContain("\\sqrt{2/3}");
  });

  it("precision, nucleons, electrons", () => {
    expect(runJob("precision", { js: [1, 5] })).toHaveLength(2);
    expect(runJob("nucleons", { tj: 7 }).T0).toEqual([1, 3, 5, 7]);
    expect(runJob("electrons", { l: 1 }).terms).toEqual(["1S", "3P", "1D"]);
  });

  it("coefficient uses the prime-factorisation engine for ordinary j", () => {
    expect(runJob("coefficient", { t: [3, 1, 2, 0, 5, 1], digits: 5 }).engine).toMatch(/prime factorisation/);
  });

  it("threej returns the n sqrt(s)/q form, the double, and the matching CG", () => {
    const res = runJob("threej", { t: [3, 3, 2, 3, -1, -2], digits: 10 });
    expect(res.r).toEqual({ n: -1n, s: 10n, q: 10n });
    expect(res.latex).toEqual({ nsq: "-\\frac{1}{10}\\sqrt{10}", pq: "-\\sqrt{\\frac{1}{10}}" });
    expect(res.decimal.text).toBe("-0.3162277660");
    expect(res.float).toBeCloseTo(-Math.sqrt(0.1), 14);
    expect(res.zero).toBeNull();
    // <3/2 3/2, 3/2 -1/2 | 1 1> = (-1)^(j1-j2+M) sqrt(3) (-1/sqrt(10)) = (-1)(-sqrt(3/10)) = +sqrt(3/10),
    // the same as the reference cg("3/2", "3/2", "3/2", "-1/2", 1, 1)
    expect(res.cg.t).toEqual([3, 3, 3, -1, 2, 2]);
    expect(res.cg.latex.pq).toBe("\\sqrt{\\frac{3}{10}}");
  });

  it("threej explains zeros", () => {
    expect(runJob("threej", { t: [2, 2, 6, 0, 0, 0], digits: 5 }).zero.rule).toBe("triangle");
    expect(runJob("threej", { t: [2, 2, 2, 0, 0, 0], digits: 5 }).zero.rule).toBe("parity-zero");
  });

  it("threej lists every broken rule", () => {
    const { zero } = runJob("threej", { t: [2, 2, 6, 2, 0, 0], digits: 5 });
    expect(zero.reasons.map((r) => r.rule)).toEqual(["m-sum", "triangle"]);
  });

  it("the naive 3j float has the sign and size of the exact value", () => {
    for (const t of [[3, 3, 2, 3, -1, -2], [30, 60, 80, 4, 4, -8], [2, 2, 2, 2, -2, 0], [5, 4, 3, 1, 2, -3]]) {
      const res = runJob("threej", { t, digits: 5 });
      expect(Math.abs(res.float - res.double), t.join()).toBeLessThan(1e-9);
    }
  });

  it("benchmark streams one row per j", () => {
    const rows = [];
    runJob("benchmark", { js: [5, 10], minMs: 1, maxSamples: 5 }, (done, total, row) => rows.push(row.j));
    expect(rows).toEqual([5, 10]);
  });

  it("rejects unknown job types", () => {
    expect(() => runJob("nope", {})).toThrow(/unknown job/);
  });
});
