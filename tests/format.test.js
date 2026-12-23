import { describe, it, expect } from "vitest";
import { cg, cgExact } from "../src/core/cg.js";
import {
  toLatex, toDecimal, decimalForm, toNumber, approxNumber, isHuge, spinLatex, spinText, formatExact, threeJSymbolLatex,
} from "../src/core/format.js";

describe("toLatex", () => {
  it("writes square roots of fractions in both styles", () => {
    const r = cg(1, 0, "1/2", "1/2", "1/2", "1/2"); // -sqrt(1/3)
    expect(toLatex(r, "frac")).toBe("-\\sqrt{\\frac{1}{3}}");
    expect(toLatex(r, "inline")).toBe("-\\sqrt{1/3}");
  });

  it("writes rational values without a root", () => {
    expect(toLatex(cg("1/2", "1/2", "1/2", "1/2", 1, 1))).toBe("1");
    expect(toLatex({ sign: -1, p: 1n, q: 4n }, "frac")).toBe("-\\frac{1}{2}");
    expect(toLatex({ sign: 1, p: 1n, q: 4n }, "inline")).toBe("1/2");
  });

  it("writes zero and integer radicands", () => {
    expect(toLatex(cg(1, 0, 1, 0, 1, 0))).toBe("0");
    expect(toLatex({ sign: 1, p: 2n, q: 1n })).toBe("\\sqrt{2}");
  });
});

describe("toDecimal", () => {
  it("truncates instead of rounding", () => {
    // sqrt(2/3) = 0.816496580927726032732...
    expect(toDecimal(cg(1, 0, 1, 0, 2, 0), 5)).toBe("0.81649");
    expect(toDecimal(cg(1, 0, 1, 0, 0, 0), 3)).toBe("-0.577");
  });

  it("pads zero", () => {
    expect(toDecimal(cg(1, 0, 1, 0, 1, 0), 4)).toBe("0.0000");
  });
});

describe("decimalForm", () => {
  it("is the plain decimal when a nonzero digit shows, and for true zeros", () => {
    expect(decimalForm(cg(1, 0, 1, 0, 0, 0), 3)).toEqual({ text: "-0.577", firstPlace: null });
    expect(decimalForm(cg(1, 0, 1, 0, 1, 0), 4)).toEqual({ text: "0.0000", firstPlace: null });
  });

  it("never shows a nonzero value as zeros", () => {
    // <60 60, 60 -60 | 120 0> = 3.31672522981246...e-36
    const tiny = cgExact(120, 120, 120, -120, 240, 0);
    expect(toDecimal(tiny, 20)).toBe("0.00000000000000000000");
    expect(decimalForm(tiny, 20)).toEqual({ text: "3.3167252298124625566e-36", firstPlace: 36 });
    expect(decimalForm(tiny, 1).text).toBe("3e-36");
  });

  it("gets powers of ten right", () => {
    for (const k of [22n, 23n, 40n]) {
      const r = { sign: -1, p: 1n, q: 10n ** (2n * k) };
      expect(decimalForm(r, 3).text).toBe(`-1.00e-${k}`);
    }
    expect(decimalForm({ sign: 1, p: 10n ** 60n - 1n, q: 10n ** 120n }, 3).text).toBe("9.99e-31");
  });
});

describe("approxNumber", () => {
  it("matches toNumber for ordinary values", () => {
    const r = cg(1, 0, 1, 0, 0, 0);
    expect(approxNumber(r)).toBeCloseTo(toNumber(r), 14);
    expect(approxNumber(cg(1, 0, 1, 0, 1, 0))).toBe(0);
  });

  it("keeps tiny values that toNumber truncates to zero", () => {
    // -sqrt(1e-60) = -1e-30, far below the 25 decimals toNumber keeps
    const tiny = { sign: -1, p: 1n, q: 10n ** 60n };
    expect(toNumber(tiny)).toBe(-0);
    expect(approxNumber(tiny)).toBeCloseTo(-1e-30, 40);
  });
});

describe("isHuge", () => {
  it("flags results with very long p and q", () => {
    expect(isHuge(cg(1, 0, 1, 0, 2, 0))).toBe(false);
    expect(isHuge(cgExact(400, 200, 400, -200, 400, 0))).toBe(true);
  });

  it("formatExact falls back to digit counts for huge values", () => {
    expect(formatExact(cgExact(400, 200, 400, -200, 400, 0))).toMatch(/digits/);
  });
});

describe("threeJSymbolLatex", () => {
  it("writes the 3j symbol as a 2 x 3 matrix", () => {
    expect(threeJSymbolLatex([3, 3, 2, 3, -1, -2])).toBe(
      "\\begin{pmatrix} \\tfrac{3}{2} & \\tfrac{3}{2} & 1 \\\\[0.3em] \\tfrac{3}{2} & {-\\tfrac{1}{2}} & {-1} \\end{pmatrix}");
  });
});

describe("spin labels", () => {
  it("renders doubled values as LaTeX", () => {
    expect(spinLatex(3)).toBe("\\tfrac{3}{2}");
    expect(spinLatex(-1)).toBe("{-\\tfrac{1}{2}}");
    expect(spinLatex(4)).toBe("2");
    expect(spinLatex(-4)).toBe("{-2}");
  });

  it("renders doubled values as text with a real minus sign", () => {
    expect(spinText(-3)).toBe("−3/2");
    expect(spinText(2)).toBe("1");
  });
});
