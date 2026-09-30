// Exact integer helpers (BigInt). Ported from reference/cg.js, section 1.

const FACT = [1n]; // FACT[n] = n!  (grows on demand, cached)

export const fact = (n) => {
  if (n < 0) throw new RangeError("factorial of negative number: " + n);
  for (let i = FACT.length; i <= n; i++) FACT.push(FACT[i - 1] * BigInt(i));
  return FACT[n];
};

// n! / m! for n >= m (exact integer)
export const factRatio = (n, m) => fact(n) / fact(m);

export const gcd = (a, b) => {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
};

// floor(sqrt(n)) for BigInt n >= 0 (Newton's method)
export const isqrt = (n) => {
  if (n < 0n) throw new RangeError("isqrt of negative number");
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2)); // x >= sqrt(n)
  while (true) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
};
