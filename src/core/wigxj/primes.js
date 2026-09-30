// Primes by the sieve of Eratosthenes (Johansson & Forssén, Sec. IV).

// All primes <= limit, ascending
export const sievePrimes = (limit) => {
  const composite = new Uint8Array(limit + 1);
  const primes = [];
  for (let i = 2; i <= limit; i++) {
    if (composite[i]) continue;
    primes.push(i);
    for (let j = i * i; j <= limit; j += i) composite[j] = 1;
  }
  return primes;
};
