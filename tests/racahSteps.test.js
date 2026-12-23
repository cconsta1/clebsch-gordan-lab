import { describe, it, expect } from "vitest";
import { cgExact } from "../src/core/cg.js";
import { racahSteps, racahLatex, passedRules } from "../src/core/racahSteps.js";
import { wig3jjExact } from "../src/core/wigxj/api.js";
import { toSignPQ } from "../src/core/wigxj/result.js";

// sign and square of sqrt(A) * S, compared by cross-multiplication
const matches = ({ A, S }, r, phase = 1) =>
  A.p * S.p * S.p * r.q === r.p * A.q * S.q * S.q && phase * Number(S.p > 0n ? 1 : S.p < 0n ? -1 : 0) === r.sign;

describe("racahSteps", () => {
  it("sqrt(A) * S is the coefficient and the 3j symbol, for every j <= 2", () => {
    let checked = 0;
    for (let tj1 = 0; tj1 <= 4; tj1++) for (let tj2 = 0; tj2 <= 4; tj2++)
      for (let tJ = Math.abs(tj1 - tj2); tJ <= tj1 + tj2; tJ += 2)
        for (let tm1 = -tj1; tm1 <= tj1; tm1 += 2) for (let tm2 = -tj2; tm2 <= tj2; tm2 += 2) {
          const tM = tm1 + tm2;
          if (Math.abs(tM) > tJ) continue;
          const t = [tj1, tm1, tj2, tm2, tJ, tM];
          const steps = racahSteps(t);
          if (!steps.terms) continue;
          expect(matches(steps, cgExact(...t)), t.join()).toBe(true);
          const phase = Math.abs((tj1 - tj2 + tM) / 2) % 2 === 0 ? 1 : -1;
          expect(matches(racahSteps(t, { symbol3j: true }), toSignPQ(wig3jjExact(tj1, tj2, tJ, tm1, tm2, -tM)), phase), t.join()).toBe(true);
          checked++;
        }
    expect(checked).toBeGreaterThan(300);
  });

  it("gives only the range of k when the numbers are too long", () => {
    const steps = racahSteps([1000, 500, 1000, -500, 1000, 0]);
    expect(steps.count).toBeGreaterThan(100);
    expect(steps.terms).toBeUndefined();
    expect(racahLatex(steps)).toBeNull();
  });

  it("writes the rules with the numbers in them", () => {
    expect(passedRules([3, 1, 2, 0, 5, 1]).map((r) => r.detail)).toEqual([
      "m₁ + m₂ = 1/2 + 0 = 1/2 = M",
      "|j₁ − j₂| ≤ J ≤ j₁ + j₂: 1/2 ≤ 5/2 ≤ 5/2",
    ]);
  });
});
