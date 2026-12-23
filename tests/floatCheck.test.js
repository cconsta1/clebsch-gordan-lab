import { describe, it, expect } from "vitest";
import { cgExact, cgFloat } from "../src/core/cg.js";
import { checkFloat, describeFloat } from "../src/core/floatCheck.js";

const check = (...t) => {
  const float = cgFloat(...t);
  const result = checkFloat(float, cgExact(...t));
  return { float, ...result, ...describeFloat(float, result) };
};

describe("checkFloat", () => {
  it("measures the error of a very small coefficient correctly", () => {
    // <60 60, 60 -60 | 120 0> = 3.3167252298124625...e-36. Truncating the exact value to
    // 25 decimals used to turn this into a 100 % error.
    const r = check(120, 120, 120, -120, 240, 0);
    expect(r.error).toBeGreaterThan(1e-50);
    expect(r.error).toBeLessThan(1e-47);
    expect(r.correctDigits).toBeGreaterThanOrEqual(12);
    expect(r.failed).toBe(false);
  });

  it("measures ordinary values and exact matches", () => {
    expect(check(3, 1, 2, 0, 5, 1).error).toBeLessThan(2e-16);
    expect(checkFloat(0.5, { sign: 1, p: 1n, q: 4n })).toEqual({ error: 0, correctDigits: Infinity, wrongSign: false });
    expect(checkFloat(0.75, { sign: 1, p: 1n, q: 4n })).toEqual({ error: 0.25, correctDigits: 0, wrongSign: false });
  });

  it("calls out a float with no correct digits", () => {
    const r = check(1000, 500, 1000, -500, 1000, 0);
    expect(r.failed).toBe(true);
    expect(r.error).toBeGreaterThan(1);
    expect(r.text).toMatch(/no correct digits/);
  });

  it("handles zeros, wrong signs and overflow", () => {
    const zero = { sign: 0, p: 0n, q: 1n }, half = { sign: 1, p: 1n, q: 4n };
    expect(describeFloat(0, checkFloat(0, zero))).toEqual({ failed: false, text: "Equal to the exact value." });
    expect(describeFloat(1e-17, checkFloat(1e-17, zero)).failed).toBe(true);
    expect(checkFloat(-0.5, half)).toMatchObject({ error: 1, correctDigits: 0, wrongSign: true });
    expect(describeFloat(NaN, checkFloat(NaN, half))).toMatchObject({ failed: true, text: expect.stringMatching(/overflow/) });
  });
});
