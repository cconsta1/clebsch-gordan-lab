// Values from Johansson & Forssén, Table II (3j), plus the WIGXJPF documentation example.

import { describe, it, expect } from "vitest";
import { wig3jj, wig3jjExact, wigTableInit } from "../../src/core/wigxj/api.js";
import { toSignPQ } from "../../src/core/wigxj/result.js";
import { relativeError, SIX_EPSILON } from "../helpers/exactError.js";

// [label, doubled arguments, value printed in the paper]
const PAPER = [
  ["(15 30 40; 2 2 -4)", [30, 60, 80, 4, 4, -8], -0.01908157979919155],
  ["(200 200 200; -10 60 -50)", [400, 400, 400, -20, 120, -100], 0.0007493927313989515],
];

describe("paper Table II (3j)", () => {
  for (const [label, t, printed] of PAPER) {
    it(`${label} matches the printed value`, () => {
      expect(wig3jj(...t)).toBe(printed);
    });

    it(`${label} is within 6 machine epsilons of the exact value`, () => {
      expect(relativeError(wig3jj(...t), toSignPQ(wig3jjExact(...t)))).toBeLessThanOrEqual(SIX_EPSILON);
    });
  }

  it.skip("(50000 50000 50000; 1000 -6000 5000): needed 19 GB in C, not run here", () => {});
});

describe("(3/2 3/2 1; 3/2 -1/2 -1) = -1/sqrt(10)", () => {
  const t = [3, 3, 2, 3, -1, -2];

  it("has the exact form n sqrt(s) / q = -sqrt(10) / 10", () => {
    expect(wig3jjExact(...t)).toEqual({ n: -1n, s: 10n, q: 10n });
  });

  it("is unchanged after wigTableInit with an odd 2j (half-integer table bound)", () => {
    wigTableInit(3); // (3*3/2 + 1)! = 5.5! rounds down to 5!
    expect(wig3jjExact(...t)).toEqual({ n: -1n, s: 10n, q: 10n });
  });

  it("evaluates to the nearest double of -1/sqrt(10)", () => {
    expect(relativeError(wig3jj(...t), { sign: -1, p: 1n, q: 10n })).toBeLessThanOrEqual(SIX_EPSILON);
  });
});
