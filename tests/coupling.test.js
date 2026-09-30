import { describe, it, expect } from "vitest";
import { exchangePhase, twoNucleonStates, twoElectronTerms } from "../src/core/coupling.js";

describe("exchangePhase", () => {
  it("equals the known formula (-1)^(2j - J) for j <= 9/2", () => {
    for (let tj = 0; tj <= 9; tj++)
      for (let tJ = 0; tJ <= 2 * tj; tJ += 2) {
        const expected = ((2 * tj - tJ) / 2) % 2 === 0 ? 1 : -1;
        expect(exchangePhase(tj, tJ), `j=${tj}/2 J=${tJ / 2}`).toBe(expected);
      }
  });
});

describe("twoNucleonStates (same output as the reference demo)", () => {
  it("j = 7/2", () => {
    const s = twoNucleonStates(7);
    expect(s.T1).toEqual([0, 2, 4, 6]);
    expect(s.T0).toEqual([1, 3, 5, 7]);
  });

  it("j = 9/2", () => {
    const s = twoNucleonStates(9);
    expect(s.T1).toEqual([0, 2, 4, 6, 8]);
    expect(s.T0).toEqual([1, 3, 5, 7, 9]);
  });

  it("isospin: T = 1 symmetric, T = 0 antisymmetric", () => {
    expect(twoNucleonStates(1).isospinPhase).toEqual({ 0: -1, 1: 1 });
  });
});

describe("twoElectronTerms (same output as the reference demo)", () => {
  it("p^2", () => expect(twoElectronTerms(1).terms).toEqual(["1S", "3P", "1D"]));
  it("d^2", () => expect(twoElectronTerms(2).terms).toEqual(["1S", "3P", "1D", "3F", "1G"]));
  it("s^2", () => expect(twoElectronTerms(0).terms).toEqual(["1S"]));
  it("i^2 reaches L = 12 (Q)", () => expect(twoElectronTerms(6).terms.at(-1)).toBe("1Q"));
});
