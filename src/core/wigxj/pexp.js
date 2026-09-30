// Small operations on prime-exponent tuples (dense Int32Array, one slot per prime).
// Multiplying numbers adds tuples; dividing subtracts them.

export const addInto = (target, source) => {
  for (let i = 0; i < source.length; i++) target[i] += source[i];
  return target;
};

export const subtract = (a, b) => {
  const out = new Int32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] - b[i];
  return out;
};

// Elementwise minimum, in place
export const minInto = (target, source) => {
  for (let i = 0; i < source.length; i++) if (source[i] < target[i]) target[i] = source[i];
  return target;
};

// Prepare a square root: every odd exponent e gives one factor to s and keeps e - 1
// (also for negative e: p^-3 = p^-4 * p), so s is a square-free integer and the
// remaining exponents are even and can be halved exactly.
export const splitRoot = (tuple) => {
  const odd = new Uint8Array(tuple.length);
  const half = new Int32Array(tuple.length);
  for (let i = 0; i < tuple.length; i++) {
    odd[i] = tuple[i] & 1; // two's complement: also 1 for negative odd values
    half[i] = (tuple[i] - odd[i]) / 2;
  }
  return { odd, half };
};

export const positivePart = (e) => (e > 0 ? e : 0);
export const negativePart = (e) => (e < 0 ? -e : 0);

// base^exponent by repeated squaring over the bits of the exponent (paper Sec. IV)
export const powBig = (base, exponent) => {
  let result = 1n;
  let square = BigInt(base);
  for (let e = exponent; e > 0; e >>= 1) {
    if (e & 1) result *= square;
    if (e > 1) square *= square;
  }
  return result;
};

// Product over primes of p^pick(e), e.g. pick = positivePart for the numerator
export const productOfPowers = (tuple, primes, pick) => {
  let product = 1n;
  for (let i = 0; i < tuple.length; i++) {
    const e = pick(tuple[i]);
    if (e > 0) product *= powBig(primes[i], e);
  }
  return product;
};

// Product of the primes flagged in a 0/1 array (the square-free s)
export const productOfFlagged = (flags, primes) => {
  let product = 1n;
  for (let i = 0; i < flags.length; i++) if (flags[i]) product *= BigInt(primes[i]);
  return product;
};
