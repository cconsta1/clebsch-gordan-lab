// Every stage of the method, checked separately.
// Part 1 feeds the paper's own 6j example {2 2 2; 2 2 2} into the generic sum
// (Table I and the Delta example of Sec. II). Part 2 traces a 3j symbol the same way.

import { describe, it, expect } from "vitest";
import { createFactTable } from "../../src/core/wigxj/factTable.js";
import { alternatingSum } from "../../src/core/wigxj/sum.js";
import { triangleTuple } from "../../src/core/wigxj/triangle.js";
import { splitRoot, addInto, productOfPowers, negativePart } from "../../src/core/wigxj/pexp.js";
import { makeResult } from "../../src/core/wigxj/result.js";
import { threeJStages } from "../../src/core/wigxj/threej.js";

const list = (tuple) => [...tuple];

// 6j sum: (k+1)! / [ prod_i (k - alpha_i)! prod_j (beta_j - k)! ], all alpha = 6, beta = 8
const TABLE_I_SPEC = {
  kmin: 6,
  kmax: 8,
  numerator: [{ base: 1, dir: +1 }],
  denominator: [...Array(4).fill({ base: -6, dir: +1 }), ...Array(3).fill({ base: 8, dir: -1 })],
};

describe("paper Table I: the 6j symbol {2 2 2; 2 2 2}", () => {
  const table = createFactTable();
  table.ensure(9); // primes 2, 3, 5, 7
  const stages = alternatingSum(table, TABLE_I_SPEC, 4);

  it("term tuples (numerator minus denominator)", () => {
    expect(stages.tuples.map(list)).toEqual([[1, 2, 1, 1], [7, 2, 1, 1], [3, 4, 1, 1]]);
  });

  it("common factor / LCD", () => {
    expect(list(stages.common)).toEqual([1, 2, 1, 1]);
  });

  it("final numerator tuples and integers", () => {
    expect(stages.reduced.map(list)).toEqual([[0, 0, 0, 0], [6, 0, 0, 0], [2, 2, 0, 0]]);
    expect(stages.integers).toEqual([1n, -64n, 36n]);
  });

  it("sum", () => expect(stages.sum).toBe(-27n));

  it("Delta product under the root: (2!^3 / 7!)^4", () => {
    const one = triangleTuple(table, 4, 4, 4, 4); // Delta(2, 2, 2), doubled arguments
    expect(list(one)).toEqual([-1, -2, -1, -1]);
    const root = [one, one, one, one].reduce((acc, t) => addInto(acc, t), new Int32Array(4));
    expect(list(root)).toEqual([-4, -8, -4, -4]);
  });

  it("square root: all exponents even, so s = 1 and the half is (-2, -4, -2, -2)", () => {
    const { odd, half } = splitRoot(new Int32Array([-4, -8, -4, -4]));
    expect(list(odd)).toEqual([0, 0, 0, 0]);
    expect(list(half)).toEqual([-2, -4, -2, -2]);
  });

  it("final exponents (-1, -2, -1, -1) = 1/630, value -27/630", () => {
    const final = addInto(new Int32Array([-2, -4, -2, -2]), stages.common);
    expect(list(final)).toEqual([-1, -2, -1, -1]);
    expect(productOfPowers(final, table.primes(), negativePart)).toBe(630n);
    expect(makeResult(-27n, 1n, 630n)).toEqual({ n: -3n, s: 1n, q: 70n }); // -0.0429
  });
});

describe("3j trace: (3/2 3/2 1; 3/2 -1/2 -1)", () => {
  const table = createFactTable();
  const stages = threeJStages(table, [3, 3, 2, 3, -1, -2]); // primes 2, 3, 5

  it("summation range is a single term, k = 0", () => {
    expect([stages.spec.kmin, stages.spec.kmax]).toEqual([0, 0]);
  });

  it("the term is 1 / (0! 1! 0! 2! 0! 1!) = 1/2, which is also the common factor", () => {
    expect(stages.sum.tuples.map(list)).toEqual([[-1, 0, 0]]);
    expect(list(stages.sum.common)).toEqual([-1, 0, 0]);
    expect(stages.sum.integers).toEqual([1n]);
  });

  it("root: Delta = 1/60 times 3! 0! 1! 2! 0! 2! = 24, so 2/5 = (1, 0, -1)", () => {
    expect(list(stages.root)).toEqual([1, 0, -1]);
  });

  it("odd exponents give s = 2 * 5 = 10; half plus common gives q = 10", () => {
    expect(stages.result).toEqual({ n: -1n, s: 10n, q: 10n });
  });
});
