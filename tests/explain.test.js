import { describe, it, expect } from "vitest";
import { cgExact } from "../src/core/cg.js";
import { selectionRule } from "../src/core/spin.js";
import { explainZero, brokenRules } from "../src/core/explain.js";

const explain = (...t) => explainZero(t, cgExact(...t));

describe("explainZero", () => {
  it("returns null for nonzero coefficients", () => {
    expect(explain(3, 1, 2, 0, 5, 1)).toBeNull();
  });

  it("names the selection rule and the fields responsible", () => {
    expect(explain(2, 2, 2, 0, 4, 0)).toMatchObject({ rule: "m1 + m2 != M", fields: ["m1", "m2", "M"] });
    expect(explain(2, 0, 2, 0, 6, 0)).toMatchObject({ rule: "triangle rule violated", fields: ["j1", "j2", "J"] });
    expect(explain(1, 3, 1, -1, 2, 2)).toMatchObject({ rule: "invalid m1 for j1", fields: ["m1"] });
    expect(explain(1, 1, 1, 0, 2, 1)).toMatchObject({ rule: "invalid m2 for j2", fields: ["m2"] });
  });

  it("explains the triangle rule with the actual numbers", () => {
    expect(explain(2, 0, 2, 0, 6, 0).detail).toContain("j₁ + j₂ = 2, J = 3");
  });

  it("separates a wrong step from a value out of range", () => {
    expect(explain(2, 1, 2, 0, 4, 1).title).toBe("m₁ has the wrong step");
    expect(explain(2, 1, 2, 0, 4, 1).detail).toContain("−1, 0, 1");
    expect(explain(2, 4, 2, 0, 4, 4).title).toBe("m₁ out of range");
  });

  it("lists every broken rule, an impossible J first", () => {
    const { reasons } = explain(2, 0, 2, 0, 3, 4); // 1 x 1 -> J = 3/2, M = 2
    expect(reasons.map((r) => r.title)).toEqual(["J has the wrong step", "M has the wrong step", "m₁ + m₂ ≠ M"]);
    expect(reasons[0].detail).toContain("J = 0, 1, 2");
  });

  it("agrees with selectionRule on what is broken", () => {
    for (let n = 0; n < 6 ** 4; n++) {
      const d = (i) => Math.floor(n / 6 ** i) % 6;
      const t = [d(0), d(1) - 2, d(2), 1, d(3), d(1) - 1];
      expect(brokenRules(t).length > 0, t.join()).toBe(selectionRule(...t) !== null);
    }
  });

  it("explains the parity zero <1 0 1 0 | 1 0>", () => {
    expect(explain(2, 0, 2, 0, 2, 0)).toMatchObject({ rule: "accidental", title: expect.stringMatching(/Parity/) });
  });

  it("explains other accidental zeros", () => {
    // Search small j for a zero that passes the rules and is not the parity case
    const found = [];
    for (let tj1 = 1; tj1 <= 8 && !found.length; tj1++)
      for (let tj2 = 1; tj2 <= 8; tj2++)
        for (let tJ = Math.abs(tj1 - tj2); tJ <= tj1 + tj2; tJ += 2)
          for (let tm1 = -tj1; tm1 <= tj1; tm1 += 2)
            for (let tm2 = -tj2; tm2 <= tj2; tm2 += 2) {
              const t = [tj1, tm1, tj2, tm2, tJ, tm1 + tm2];
              const e = Math.abs(tm1 + tm2) <= tJ ? explain(...t) : null;
              if (e?.rule === "accidental" && !(tm1 === 0 && tm2 === 0)) found.push(e);
            }
    expect(found.length).toBeGreaterThan(0);
    expect(found[0].title).toBe("Accidental zero");
  });
});
