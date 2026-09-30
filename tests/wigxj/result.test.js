// Result object: reduction, conversions, safe double conversion, zero reasons.

import { describe, it, expect } from "vitest";
import { makeResult, toSignPQ, toDecimal, toDouble, isZero, toLatex, toText } from "../../src/core/wigxj/result.js";
import { wig3jj, wig3jjExact, wig3jjZeroReason, wig3jjStages } from "../../src/core/wigxj/api.js";
import { relativeError, SIX_EPSILON } from "../helpers/exactError.js";
import { seededRandom, random3j } from "../helpers/random.js";

describe("result object", () => {
  it("reduces n/q", () => {
    expect(makeResult(-27n, 1n, 630n)).toEqual({ n: -3n, s: 1n, q: 70n });
    expect(isZero(makeResult(0n, 5n, 7n))).toBe(true);
  });

  it("converts to the reduced sign/p/q form of cgExact", () => {
    expect(toSignPQ({ n: -1n, s: 10n, q: 10n })).toEqual({ sign: -1, p: 1n, q: 10n });
    expect(toSignPQ({ n: 3n, s: 14n, q: 20n })).toEqual({ sign: 1, p: 63n, q: 200n });
  });

  it("gives exact truncated decimals", () => {
    expect(toDecimal({ n: -1n, s: 10n, q: 10n }, 12)).toBe("-0.316227766016");
  });

  it("writes n sqrt(s) / q in its simplest LaTeX and text forms", () => {
    const cases = [
      [{ n: -1n, s: 10n, q: 10n }, "-\\frac{1}{10}\\sqrt{10}", "-1/10 √10"],
      [{ n: 3n, s: 1n, q: 4n }, "\\frac{3}{4}", "3/4"],
      [{ n: 1n, s: 2n, q: 1n }, "\\sqrt{2}", "√2"],
      [{ n: -1n, s: 2n, q: 1n }, "-\\sqrt{2}", "-√2"],
      [{ n: 2n, s: 3n, q: 1n }, "2\\sqrt{3}", "2 √3"],
      [{ n: 0n, s: 1n, q: 1n }, "0", "0"],
    ];
    for (const [r, latex, text] of cases) {
      expect(toLatex(r)).toBe(latex);
      expect(toText(r)).toBe(text);
    }
  });
});

describe("toDouble", () => {
  it("never overflows, even when n, s, q have thousands of digits", () => {
    const huge = 10n ** 2000n;
    // 3 sqrt(7) / 10, blown up by 10^2000 in n and q
    expect(toDouble({ n: 3n * huge, s: 7n, q: 10n * huge })).toBeCloseTo((3 * Math.sqrt(7)) / 10, 15);
    // huge s: sqrt(2 * 10^4000) / 10^2000 = sqrt(2)
    expect(toDouble({ n: 1n, s: 2n * huge * huge, q: huge })).toBeCloseTo(Math.SQRT2, 15);
  });

  it("stays within 6 machine epsilons on 2000 seeded random symbols up to 2j = 120", () => {
    const rand = seededRandom(7);
    let worst = 0;
    for (let i = 0; i < 2000; i++) {
      const t = random3j(rand, 120);
      const exact = toSignPQ(wig3jjExact(...t));
      if (exact.sign !== 0) worst = Math.max(worst, relativeError(wig3jj(...t), exact));
    }
    expect(worst).toBeLessThanOrEqual(SIX_EPSILON);
  });
});

describe("zero reasons", () => {
  it("names each trivial-zero rule", () => {
    expect(wig3jjZeroReason(2, 2, 2, 2, 2, 2).rule).toBe("m-sum");
    expect(wig3jjZeroReason(2, 2, 6, 0, 0, 0).rule).toBe("triangle");
    expect(wig3jjZeroReason(2, 2, 2, 4, -2, -2).rule).toBe("m-range");
    expect(wig3jjZeroReason(2, 1, 1, 1, 0, -1).rule).toBe("parity");
    expect(wig3jjZeroReason(1, 1, 1, 1, 1, 1).rule).toBe("j-sum"); // (1/2 1/2 1/2; 1/2 1/2 1/2)
    expect(wig3jjZeroReason(-2, 2, 2, 0, 0, 0).rule).toBe("negative-j");
    expect(wig3jjZeroReason(2, 2, 2, 0, 0, 0)).toBeNull();
  });

  it("explains the parity zero (1 1 1; 0 0 0)", () => {
    expect(wig3jjExact(2, 2, 2, 0, 0, 0)).toEqual({ n: 0n, s: 1n, q: 1n });
    expect(wig3jjStages(2, 2, 2, 0, 0, 0).zero.rule).toBe("parity-zero");
  });
});
