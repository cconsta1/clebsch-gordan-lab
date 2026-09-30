import { describe, it, expect } from "vitest";
import { benchmarkRow, benchmarkSeries } from "../../src/core/bench.js";

describe("benchmark core", () => {
  it("times both methods on the same cases and checks they agree", () => {
    const row = benchmarkRow(20, { minMs: 5, maxSamples: 20 });
    expect(row.agree).toBe(true);
    expect(row.samples).toBeGreaterThanOrEqual(5);
    expect(row.oldUs).toBeGreaterThan(0);
    expect(row.newUs).toBeGreaterThan(0);
  });

  it("reports progress once per j", () => {
    const seen = [];
    benchmarkSeries([5, 10], { minMs: 1, maxSamples: 5 }, (done, total, row) => seen.push([done, total, row.j]));
    expect(seen).toEqual([[1, 2, 5], [2, 2, 10]]);
  });
});
