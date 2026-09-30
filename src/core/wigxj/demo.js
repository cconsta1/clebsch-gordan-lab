// Data for the "how it works" figure: factorials as prime-exponent bars.

import { createFactTable } from "./factTable.js";
import { productOfPowers, positivePart } from "./pexp.js";

const table = createFactTable();

// n! -> exponents of the primes <= n
export const factorialExponents = (n) => {
  table.ensure(n);
  return [...table.factorialRow(n)];
};

// num! / (den1! den2! ...) as three rows of exponents over the primes <= num:
// the numerator, the combined denominator, and the quotient (an integer)
export const quotientDemo = (num, dens) => {
  table.ensure(num);
  const primes = table.primes().filter((p) => p <= num);
  const numerator = [...table.factorialRow(num)];
  const denominator = new Int32Array(primes.length);
  for (const d of dens) table.addFactorial(denominator, d, +1);
  const quotient = numerator.map((e, i) => e - denominator[i]);
  const value = productOfPowers(new Int32Array(quotient), primes, positivePart);
  return { primes, numerator, denominator: [...denominator], quotient, value };
};
