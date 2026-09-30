// Factorisations of every integer in a range, without trial division
// (Johansson & Forssén, Sec. IV): enumerate each prime power p^e and walk
// its multiples. An integer m gets +1 in the exponent of p for every
// power of p that divides it, which adds up to its full exponent.
//
// A factorisation is a flat sparse list [primeIndex, exponent, primeIndex, exponent, ...]
// with prime indices ascending.

// Add 1 to the exponent of primeIndex in a sparse list (entries arrive in prime order)
const bump = (list, primeIndex) => {
  const last = list.length - 2;
  if (last >= 0 && list[last] === primeIndex) list[last + 1]++;
  else list.push(primeIndex, 1);
};

// First multiple of step that is >= from
const firstMultiple = (step, from) => Math.ceil(from / step) * step;

// Factorisations of from..to (inclusive), as an array indexed by m - from
export const factoriseRange = (primes, from, to) => {
  const lists = Array.from({ length: to - from + 1 }, () => []);
  primes.forEach((p, index) => {
    for (let power = p; power <= to; power *= p)
      for (let m = firstMultiple(power, from); m <= to; m += power) bump(lists[m - from], index);
  });
  return lists;
};

// Sparse list -> integer, for tests and debugging
export const sparseToNumber = (list, primes) => {
  let value = 1;
  for (let i = 0; i < list.length; i += 2) value *= primes[list[i]] ** list[i + 1];
  return value;
};
