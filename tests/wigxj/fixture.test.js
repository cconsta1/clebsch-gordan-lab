// Exact comparison with SymPy (tests/fixtures/wigner3j.json, made by scripts/make_reference.py).
// Skipped when the fixture has not been generated.

import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { wig3jj, wig3jjExact } from "../../src/core/wigxj/api.js";
import { toSignPQ } from "../../src/core/wigxj/result.js";
import { relativeError, SIX_EPSILON } from "../helpers/exactError.js";

const FIXTURE = new URL("../fixtures/wigner3j.json", import.meta.url);
const hasFixture = existsSync(FIXTURE);
const symbols = hasFixture ? JSON.parse(readFileSync(FIXTURE, "utf8")).symbols : [];

const expected = ({ sign, p, q }) => ({ sign, p: BigInt(p), q: BigInt(q) });

describe.skipIf(!hasFixture)("SymPy fixture (run: python3 scripts/make_reference.py)", () => {
  it("contains the exhaustive small set and the large symbols", () => {
    expect(symbols.length).toBeGreaterThan(4451);
    expect(Math.max(...symbols.map((s) => Math.max(...s.t.slice(0, 3))))).toBeGreaterThanOrEqual(1000);
  });

  it("matches every symbol exactly (sign, p, q)", () => {
    const mismatches = symbols.filter((s) => {
      const got = toSignPQ(wig3jjExact(...s.t)), want = expected(s);
      return got.sign !== want.sign || got.p !== want.p || got.q !== want.q;
    });
    expect(mismatches.map((s) => s.t.join(" "))).toEqual([]);
  });

  it("stays within 6 machine epsilons of the exact value for every nonzero symbol", () => {
    const worst = symbols
      .filter((s) => s.sign !== 0)
      .reduce((max, s) => Math.max(max, relativeError(wig3jj(...s.t), expected(s))), 0);
    expect(worst).toBeLessThanOrEqual(SIX_EPSILON);
  });

  it("agrees with SymPy's 30-digit decimal", () => {
    for (const s of symbols.filter((x) => x.sign !== 0))
      expect(Math.abs(wig3jj(...s.t) / Number(s.decimal) - 1), s.t.join(" ")).toBeLessThanOrEqual(SIX_EPSILON + 1e-29);
  });
});
