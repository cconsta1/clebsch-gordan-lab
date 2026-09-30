// cgjjExact must equal cgExact from the untouched reference/cg.js exactly.

import { describe, it, expect } from "vitest";
import { cgjjExact } from "../../src/core/wigxj/api.js";
import { toSignPQ } from "../../src/core/wigxj/result.js";
import { loadReference } from "../helpers/reference.js";
import { seededRandom, randomCg } from "../helpers/random.js";

const ref = loadReference();

const agrees = (t) => {
  const a = toSignPQ(cgjjExact(...t)), b = ref.cgExact(...t);
  return a.sign === b.sign && a.p === b.p && a.q === b.q;
};

// Every (tj1, tm1, tj2, tm2, tJ, tM) with j <= 4 and valid m's, zeros included
const smallCases = () => {
  const out = [];
  for (let tj1 = 0; tj1 <= 8; tj1++)
    for (let tj2 = 0; tj2 <= 8; tj2++)
      for (let tJ = 0; tJ <= 8; tJ++)
        for (let tm1 = -tj1; tm1 <= tj1; tm1 += 2)
          for (let tm2 = -tj2; tm2 <= tj2; tm2 += 2)
            for (let tM = -tJ; tM <= tJ; tM += 2) out.push([tj1, tm1, tj2, tm2, tJ, tM]);
  return out;
};

describe("cgjjExact agrees exactly with reference cgExact", () => {
  it("for every case with j <= 4 (including zeros)", () => {
    const cases = smallCases();
    expect(cases.length).toBeGreaterThan(40000);
    expect(cases.filter((t) => !agrees(t)).map((t) => t.join(" "))).toEqual([]);
  });

  it("for 300 seeded random cases with j <= 100", () => {
    const rand = seededRandom(20260927);
    const cases = Array.from({ length: 300 }, () => randomCg(rand, 200));
    expect(cases.filter((t) => !agrees(t)).map((t) => t.join(" "))).toEqual([]);
  });
});
