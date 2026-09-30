import { describe, it, expect } from "vitest";
import { precisionRow, precisionSeries, mergeJs, PRECISION_JS } from "../src/core/precision.js";
import { decadeBounds, decadeTicks, oneTwoFiveTicks, powerLabel, pointKind, logMap } from "../src/core/logScale.js";

describe("precision series (matches precisionDemo output)", () => {
  it("reproduces the reference exact decimals", () => {
    expect(precisionRow(5).exactDecimal).toBe("-0.32025630761017426696");
    expect(precisionRow(100).exactDecimal).toBe("0.01118014950984734924");
    expect(precisionRow(500).exactDecimal).toBe("0.02800180222776195770");
  });

  it("shows the float breakdown: tiny error at j = 5, garbage at j = 100", () => {
    expect(precisionRow(5).absError).toBeLessThan(1e-15);
    expect(precisionRow(100).absError).toBeGreaterThan(0.1);
    expect(precisionRow(1).absError).toBe(0);
  });

  it("streams one progress call per row", () => {
    const seen = [];
    precisionSeries([1, 5], (done, total, row) => seen.push([done, total, row.j]));
    expect(seen).toEqual([[1, 2, 1], [2, 2, 5]]);
  });

  it("merges extra j values into the default list", () => {
    expect(mergeJs(PRECISION_JS, [700, 5, 1000])).toEqual([...PRECISION_JS, 700, 1000]);
  });
});

describe("log scale helpers", () => {
  it("finds whole-decade bounds, ignoring zeros and non-finite values", () => {
    expect(decadeBounds([0, 4.4e-16, 3.6e-1, Infinity])).toEqual([-16, 0]);
    expect(decadeBounds([], { minLo: -17 })).toEqual([-17, 2]);
  });

  it("picks at most maxTicks decade ticks on a nice step", () => {
    expect(decadeTicks(-16, 0, 8)).toEqual([-16, -14, -12, -10, -8, -6, -4, -2, 0]);
    expect(decadeTicks(-17, 60, 8).length).toBeLessThanOrEqual(9);
  });

  it("builds 1-2-5 ticks for the j axis", () => {
    expect(oneTwoFiveTicks(1, 500)).toEqual([1, 2, 5, 10, 20, 50, 100, 200, 500]);
  });

  it("maps decades linearly", () => {
    const y = logMap([-16, 0], [100, 0]);
    expect(y(1)).toBe(0);
    expect(y(1e-8)).toBe(50);
  });

  it("labels powers and classifies points", () => {
    expect(powerLabel(-16)).toBe("10⁻¹⁶");
    expect(powerLabel(0)).toBe("1");
    expect(pointKind(0)).toBe("zero");
    expect(pointKind(NaN)).toBe("overflow");
    expect(pointKind(1e-3)).toBe("value");
  });
});
