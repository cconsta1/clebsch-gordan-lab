// Unit tests for the building blocks: primes, factorisation, factorial table, tuples.

import { describe, it, expect, vi } from "vitest";
import { sievePrimes } from "../../src/core/wigxj/primes.js";
import { factoriseRange, sparseToNumber } from "../../src/core/wigxj/factorise.js";
import { createFactTable, estimateTableBytes } from "../../src/core/wigxj/factTable.js";
import { splitRoot, powBig, productOfPowers, positivePart, negativePart, minInto } from "../../src/core/wigxj/pexp.js";
import { fact } from "../../src/core/bigint.js";
import { quotientDemo, factorialExponents } from "../../src/core/wigxj/demo.js";

// Exponent of p in n! by Legendre's formula, as an independent check
const legendre = (n, p) => {
  let e = 0;
  for (let power = p; power <= n; power *= p) e += Math.floor(n / power);
  return e;
};

describe("primes and factorisation", () => {
  it("sieves the primes", () => {
    expect(sievePrimes(30)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
    expect(sievePrimes(10000)).toHaveLength(1229);
  });

  it("factorises every integer in a range without trial division", () => {
    const primes = sievePrimes(2000);
    const lists = factoriseRange(primes, 2, 2000);
    lists.forEach((list, i) => expect(sparseToNumber(list, primes)).toBe(i + 2));
    expect(lists[720 - 2]).toEqual([0, 4, 1, 2, 2, 1]); // 720 = 2^4 3^2 5
  });

  it("factorises a range that does not start at 2", () => {
    const primes = sievePrimes(100);
    expect(factoriseRange(primes, 96, 100).map((l) => sparseToNumber(l, primes))).toEqual([96, 97, 98, 99, 100]);
  });
});

describe("factorial table", () => {
  it("stores 7! = 2^4 3^2 5 7 as (4, 2, 1, 1)", () => {
    const table = createFactTable();
    table.ensure(10);
    expect([...table.factorialRow(7)]).toEqual([4, 2, 1, 1]);
    expect([...table.factorialRow(1)]).toEqual([]);
  });

  it("agrees with Legendre's formula for every n <= 400", () => {
    const table = createFactTable();
    table.ensure(400);
    const primes = table.primes();
    for (let n = 0; n <= 400; n++)
      expect([...table.factorialRow(n)], `${n}!`).toEqual(primes.filter((p) => p <= n).map((p) => legendre(n, p)));
  });

  it("gives the same rows when grown in steps", () => {
    const stepped = createFactTable(), direct = createFactTable();
    [5, 50, 51, 300].forEach((n) => stepped.ensure(n));
    direct.ensure(300);
    for (let n = 0; n <= 300; n++) expect(stepped.factorialRow(n)).toEqual(direct.factorialRow(n));
  });

  it("reconstructs 60! exactly", () => {
    const table = createFactTable();
    table.ensure(60);
    expect(productOfPowers(table.factorialRow(60), table.primes(), positivePart)).toBe(fact(60));
  });

  it("rejects a non-integer size instead of building a broken table", () => {
    expect(() => createFactTable().ensure(5.5)).toThrow(RangeError);
  });

  it("estimates its own size and warns above the threshold", () => {
    const onWarn = vi.fn();
    const table = createFactTable({ warnBytes: 10_000, onWarn });
    table.ensure(200);
    expect(table.bytes()).toBe(estimateTableBytes(200));
    table.ensure(400);
    expect(onWarn).toHaveBeenCalledTimes(1);
  });
});

describe("how-it-works demo data", () => {
  it("12! / (5! 7!) = 792 = 2^3 3^2 11", () => {
    const demo = quotientDemo(12, [5, 7]);
    expect(demo.primes).toEqual([2, 3, 5, 7, 11]);
    expect(demo.numerator).toEqual([10, 5, 2, 1, 1]);
    expect(demo.denominator).toEqual([7, 3, 2, 1, 0]);
    expect(demo.quotient).toEqual([3, 2, 0, 0, 1]);
    expect(demo.value).toBe(792n);
    expect(factorialExponents(7)).toEqual([4, 2, 1, 1]);
  });
});

describe("exponent tuples", () => {
  it("splits odd exponents into s, including negative ones", () => {
    const { odd, half } = splitRoot(new Int32Array([3, -3, 4, -4, 0, 1, -1]));
    expect([...odd]).toEqual([1, 1, 0, 0, 0, 1, 1]);
    expect([...half]).toEqual([1, -2, 2, -2, 0, 0, -1]); // p^-3 = p^-4 * p
  });

  it("raises to powers by repeated squaring", () => {
    expect(powBig(3, 0)).toBe(1n);
    expect(powBig(2, 100)).toBe(2n ** 100n);
    expect(powBig(7, 13)).toBe(7n ** 13n);
  });

  it("splits a tuple into numerator and denominator", () => {
    const tuple = new Int32Array([2, -1, 0, 1]); // 2^2 3^-1 7 = 28/3
    expect(productOfPowers(tuple, [2, 3, 5, 7], positivePart)).toBe(28n);
    expect(productOfPowers(tuple, [2, 3, 5, 7], negativePart)).toBe(3n);
  });

  it("takes elementwise minima in place", () => {
    expect([...minInto(new Int32Array([1, 5, -2]), new Int32Array([3, 0, -1]))]).toEqual([1, 0, -2]);
  });
});
