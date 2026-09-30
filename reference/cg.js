"use strict";
// ============================================================================
//  Clebsch-Gordan coefficients from scratch in JavaScript
//  - exact arithmetic with BigInt (no libraries)
//  - naive floating point version for comparison
//  - test suite and physics demos (two nucleons, two electrons)
//
//  Convention: Condon-Shortley phases (same as Suhonen, Edmonds, PDG tables).
//  All angular momenta are stored DOUBLED as integers: j = 3/2 -> tj = 3.
//
//  Usage (Node):
//    node cg.js                      run tests and demos
//    node cg.js j1 m1 j2 m2 J M      single coefficient, e.g.
//    node cg.js 3/2 1/2 1 0 5/2 1/2
// ============================================================================

// ---------------------------------------------------------------------------
// 1. Exact integer helpers
// ---------------------------------------------------------------------------

const FACT = [1n]; // FACT[n] = n!  (grows on demand, cached)

function fact(n) {
  if (n < 0) throw new RangeError("factorial of negative number: " + n);
  for (let i = FACT.length; i <= n; i++) FACT.push(FACT[i - 1] * BigInt(i));
  return FACT[n];
}

// n! / m! for n >= m (exact integer)
function factRatio(n, m) {
  return fact(n) / fact(m);
}

function gcd(a, b) {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

// floor(sqrt(n)) for BigInt n >= 0 (Newton's method)
function isqrt(n) {
  if (n < 0n) throw new RangeError("isqrt of negative number");
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2)); // x >= sqrt(n)
  while (true) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

// ---------------------------------------------------------------------------
// 2. Input parsing and selection rules
// ---------------------------------------------------------------------------

// "3/2" -> 3, "2" -> 4, "-1/2" -> -1, "1.5" -> 3
function parseSpin(s) {
  s = String(s).trim();
  let t;
  if (s.includes("/")) {
    const [a, b] = s.split("/").map(Number);
    if (b === 2) t = a;
    else if (b === 1) t = 2 * a;
    else throw new Error(`"${s}": only integers and halves are allowed`);
  } else {
    t = 2 * Number(s);
  }
  if (!Number.isInteger(t)) throw new Error(`"${s}" is not an integer or half-integer`);
  return t;
}

function spinToString(t) {
  return t % 2 === 0 ? String(t / 2) : `${t}/2`;
}

// Returns null if allowed, otherwise the reason the coefficient vanishes.
function selectionRule(tj1, tm1, tj2, tm2, tJ, tM) {
  const all = [tj1, tm1, tj2, tm2, tJ, tM];
  if (!all.every(Number.isInteger)) return "non-integer doubled value";
  if (tj1 < 0 || tj2 < 0 || tJ < 0) return "negative angular momentum";
  if (Math.abs(tm1) > tj1 || (tj1 - tm1) % 2 !== 0) return "invalid m1 for j1";
  if (Math.abs(tm2) > tj2 || (tj2 - tm2) % 2 !== 0) return "invalid m2 for j2";
  if (Math.abs(tM) > tJ || (tJ - tM) % 2 !== 0) return "invalid M for J";
  if (tm1 + tm2 !== tM) return "m1 + m2 != M";
  if (tJ < Math.abs(tj1 - tj2) || tJ > tj1 + tj2 || (tj1 + tj2 + tJ) % 2 !== 0)
    return "triangle rule violated";
  return null;
}

// ---------------------------------------------------------------------------
// 3. Exact Clebsch-Gordan coefficient (Racah formula)
//
//  <j1 m1 j2 m2 | J M> = sqrt(A) * S
//
//  A = (2J+1) (J+j1-j2)! (J-j1+j2)! (j1+j2-J)! (J+M)! (J-M)!
//      (j1-m1)! (j1+m1)! (j2-m2)! (j2+m2)! / (j1+j2+J+1)!
//
//  S = sum_k (-1)^k / [ k! (j1+j2-J-k)! (j1-m1-k)! (j2+m2-k)!
//                       (J-j2+m1+k)! (J-j1-m2+k)! ]
//
//  Trick: multiply S by a common factor Mc so every term becomes an
//  integer (ratio of factorials). Then S = I / Mc exactly, and
//  CG^2 = A * I^2 / Mc^2 is a reduced fraction p/q.
//
//  Result object: { sign: -1 | 0 | 1, p: BigInt, q: BigInt }
//  meaning  CG = sign * sqrt(p / q)
// ---------------------------------------------------------------------------

const ZERO = Object.freeze({ sign: 0, p: 0n, q: 1n });

function cgExact(tj1, tm1, tj2, tm2, tJ, tM) {
  if (selectionRule(tj1, tm1, tj2, tm2, tJ, tM) !== null) return ZERO;

  // All of these are guaranteed to be non-negative integers by the rules above
  const a = (tJ + tj1 - tj2) / 2;
  const b = (tJ - tj1 + tj2) / 2;
  const c = (tj1 + tj2 - tJ) / 2;
  const d = (tj1 + tj2 + tJ) / 2 + 1;
  const e = (tJ + tM) / 2;
  const f = (tJ - tM) / 2;
  const g = (tj1 - tm1) / 2;
  const h = (tj1 + tm1) / 2;
  const i = (tj2 - tm2) / 2;
  const jj = (tj2 + tm2) / 2;
  const u = (tJ - tj2 + tm1) / 2; // may be negative
  const v = (tJ - tj1 - tm2) / 2; // may be negative

  // Prefactor A = N / D
  const N = BigInt(tJ + 1) * fact(a) * fact(b) * fact(c) *
            fact(e) * fact(f) * fact(g) * fact(h) * fact(i) * fact(jj);
  const D = fact(d);

  // Summation range: every factorial argument must be >= 0
  const kmin = Math.max(0, -u, -v);
  const kmax = Math.min(c, g, jj);
  if (kmin > kmax) return ZERO;

  // Common multiplier Mc makes each term an integer
  let I = 0n;
  for (let k = kmin; k <= kmax; k++) {
    const term =
      factRatio(kmax, k) *
      factRatio(c - kmin, c - k) *
      factRatio(g - kmin, g - k) *
      factRatio(jj - kmin, jj - k) *
      factRatio(u + kmax, u + k) *
      factRatio(v + kmax, v + k);
    I += k % 2 === 0 ? term : -term;
  }
  if (I === 0n) return ZERO;

  const Mc = fact(kmax) * fact(c - kmin) * fact(g - kmin) *
             fact(jj - kmin) * fact(u + kmax) * fact(v + kmax);

  let p = N * I * I;
  let q = D * Mc * Mc;
  const r = gcd(p, q);
  p /= r;
  q /= r;
  return { sign: I > 0n ? 1 : -1, p, q };
}

// Convenience wrapper taking strings or numbers like "3/2", 1, "-1/2"
function cg(j1, m1, j2, m2, J, M) {
  return cgExact(...[j1, m1, j2, m2, J, M].map(parseSpin));
}

// ---------------------------------------------------------------------------
// 4. Output formatting
// ---------------------------------------------------------------------------

// Exact symbolic form, e.g. "-√(2/3)", "1/2", "0"
function formatExact(r, maxLen = 80) {
  if (r.sign === 0) return "0";
  const s = r.sign < 0 ? "-" : "";
  const sp = isqrt(r.p), sq = isqrt(r.q);
  if (sp * sp === r.p && sq * sq === r.q) {
    return s + (sq === 1n ? `${sp}` : `${sp}/${sq}`);
  }
  const body = r.q === 1n ? `√${r.p}` : `√(${r.p}/${r.q})`;
  if (body.length <= maxLen) return s + body;
  return `${s}√(p/q)  [p: ${r.p.toString().length} digits, q: ${r.q.toString().length} digits]`;
}

// Exact decimal expansion truncated to `digits` places (no rounding errors)
function toDecimal(r, digits = 20) {
  if (r.sign === 0) return "0." + "0".repeat(digits);
  const scale = 10n ** BigInt(2 * digits);
  const x = isqrt((r.p * scale) / r.q).toString().padStart(digits + 1, "0");
  const intPart = x.slice(0, x.length - digits);
  const fracPart = x.slice(x.length - digits);
  return (r.sign < 0 ? "-" : "") + intPart + "." + fracPart;
}

function toNumber(r) {
  return parseFloat(toDecimal(r, 25));
}

// ---------------------------------------------------------------------------
// 5. Naive floating point version (for the precision comparison)
//    Same Racah formula, log-factorials, plain double precision sum.
// ---------------------------------------------------------------------------

const LOGF = [0];
function logFact(n) {
  for (let i = LOGF.length; i <= n; i++) LOGF.push(LOGF[i - 1] + Math.log(i));
  return LOGF[n];
}

function cgFloat(tj1, tm1, tj2, tm2, tJ, tM) {
  if (selectionRule(tj1, tm1, tj2, tm2, tJ, tM) !== null) return 0;
  const a = (tJ + tj1 - tj2) / 2, b = (tJ - tj1 + tj2) / 2;
  const c = (tj1 + tj2 - tJ) / 2, d = (tj1 + tj2 + tJ) / 2 + 1;
  const e = (tJ + tM) / 2, f = (tJ - tM) / 2;
  const g = (tj1 - tm1) / 2, h = (tj1 + tm1) / 2;
  const i = (tj2 - tm2) / 2, jj = (tj2 + tm2) / 2;
  const u = (tJ - tj2 + tm1) / 2, v = (tJ - tj1 - tm2) / 2;

  const logA = Math.log(tJ + 1) + logFact(a) + logFact(b) + logFact(c) +
               logFact(e) + logFact(f) + logFact(g) + logFact(h) +
               logFact(i) + logFact(jj) - logFact(d);

  const kmin = Math.max(0, -u, -v), kmax = Math.min(c, g, jj);
  let sum = 0;
  for (let k = kmin; k <= kmax; k++) {
    const logDen = logFact(k) + logFact(c - k) + logFact(g - k) +
                   logFact(jj - k) + logFact(u + k) + logFact(v + k);
    const term = Math.exp(0.5 * logA - logDen);
    sum += k % 2 === 0 ? term : -term;
  }
  return sum;
}

// ---------------------------------------------------------------------------
// 6. Test suite
// ---------------------------------------------------------------------------

function sameExact(x, y) {
  return x.sign === y.sign && x.p === y.p && x.q === y.q;
}

function negate(r) {
  return r.sign === 0 ? r : { sign: -r.sign, p: r.p, q: r.q };
}

// All allowed (tm1, tm2) pairs for fixed tj1, tj2, tM
function mPairs(tj1, tj2, tM) {
  const out = [];
  for (let tm1 = -tj1; tm1 <= tj1; tm1 += 2) {
    const tm2 = tM - tm1;
    if (Math.abs(tm2) <= tj2) out.push([tm1, tm2]);
  }
  return out;
}

function runTests(verbose = true) {
  let passed = 0, failed = 0;
  const check = (ok, label) => {
    if (ok) passed++;
    else { failed++; console.log("  FAIL: " + label); }
  };

  // (a) Textbook table values, written as [j1,m1,j2,m2,J,M, expected string]
  const table = [
    ["1/2", "1/2", "1/2", "-1/2", 1, 0, "√(1/2)"],
    ["1/2", "-1/2", "1/2", "1/2", 1, 0, "√(1/2)"],
    ["1/2", "1/2", "1/2", "-1/2", 0, 0, "√(1/2)"],
    ["1/2", "-1/2", "1/2", "1/2", 0, 0, "-√(1/2)"],
    ["1/2", "1/2", "1/2", "1/2", 1, 1, "1"],
    [1, 1, 1, -1, 0, 0, "√(1/3)"],
    [1, 0, 1, 0, 0, 0, "-√(1/3)"],
    [1, 1, 1, -1, 1, 0, "√(1/2)"],
    [1, 0, 1, 0, 1, 0, "0"],
    [1, 1, 1, -1, 2, 0, "√(1/6)"],
    [1, 0, 1, 0, 2, 0, "√(2/3)"],
    [1, 1, "1/2", "-1/2", "3/2", "1/2", "√(1/3)"],
    [1, 0, "1/2", "1/2", "3/2", "1/2", "√(2/3)"],
    [1, 1, "1/2", "-1/2", "1/2", "1/2", "√(2/3)"],
    [1, 0, "1/2", "1/2", "1/2", "1/2", "-√(1/3)"],
    [2, 1, 1, -1, 1, 0, "√(3/10)"],
    [2, 0, 1, 0, 1, 0, "-√(2/5)"],
  ];
  for (const row of table) {
    const got = formatExact(cg(...row.slice(0, 6)));
    check(got === row[6], `<${row.slice(0, 6).join(" ")}> expected ${row[6]}, got ${got}`);
  }

  // Loop over all small cases for the structural tests
  const maxT = 8; // j up to 4
  for (let tj1 = 0; tj1 <= maxT; tj1++) {
    for (let tj2 = 0; tj2 <= maxT; tj2++) {
      for (let tJ = Math.abs(tj1 - tj2); tJ <= tj1 + tj2; tJ += 2) {
        const phase = ((tj1 + tj2 - tJ) / 2) % 2 === 0 ? 1 : -1;
        for (let tM = -tJ; tM <= tJ; tM += 2) {
          // (b) Completeness: sum over m1 of CG^2 = 1, done in exact rationals
          let num = 0n, den = 1n;
          for (const [tm1, tm2] of mPairs(tj1, tj2, tM)) {
            const r = cgExact(tj1, tm1, tj2, tm2, tJ, tM);
            if (r.sign === 0) continue;
            num = num * r.q + r.p * den;
            den = den * r.q;
            const gg = gcd(num, den);
            num /= gg; den /= gg;

            // (c) Exchange symmetry: <j2 m2 j1 m1|JM> = (-1)^(j1+j2-J) <j1 m1 j2 m2|JM>
            const swapped = cgExact(tj2, tm2, tj1, tm1, tJ, tM);
            check(sameExact(swapped, phase === 1 ? r : negate(r)),
              `exchange symmetry ${[tj1, tm1, tj2, tm2, tJ, tM]}`);

            // (d) Reflection: <j1 -m1 j2 -m2|J -M> = (-1)^(j1+j2-J) <j1 m1 j2 m2|JM>
            const refl = cgExact(tj1, -tm1, tj2, -tm2, tJ, -tM);
            check(sameExact(refl, phase === 1 ? r : negate(r)),
              `reflection symmetry ${[tj1, tm1, tj2, tm2, tJ, tM]}`);

            // (e) Float version agrees for small j
            check(Math.abs(cgFloat(tj1, tm1, tj2, tm2, tJ, tM) - toNumber(r)) < 1e-12,
              `float agreement ${[tj1, tm1, tj2, tm2, tJ, tM]}`);
          }
          check(num === 1n && den === 1n, `completeness ${[tj1, tj2, tJ, tM]} gave ${num}/${den}`);

          // (f) Orthogonality between different J (fixed point with 60 digits)
          for (let tJp = tJ + 2; tJp <= tj1 + tj2; tJp += 2) {
            if (Math.abs(tM) > tJp) continue;
            const P = 60, scale = 10n ** BigInt(2 * P);
            let s = 0n;
            for (const [tm1, tm2] of mPairs(tj1, tj2, tM)) {
              const x = cgExact(tj1, tm1, tj2, tm2, tJ, tM);
              const y = cgExact(tj1, tm1, tj2, tm2, tJp, tM);
              if (x.sign === 0 || y.sign === 0) continue;
              const xv = BigInt(x.sign) * isqrt((x.p * scale) / x.q);
              const yv = BigInt(y.sign) * isqrt((y.p * scale) / y.q);
              s += xv * yv;
            }
            const tol = 10n ** BigInt(2 * P - 50); // |sum| < 1e-50
            check((s < 0n ? -s : s) < tol, `orthogonality ${[tj1, tj2, tJ, tJp, tM]}`);
          }
        }
      }
    }
  }

  if (verbose) console.log(`Tests: ${passed} passed, ${failed} failed`);
  return failed === 0;
}

// ---------------------------------------------------------------------------
// 7. Physics demos
// ---------------------------------------------------------------------------

// Exchange phase of the coupled two-particle state |j j; J M>, computed
// directly from the CG coefficients (not from the known formula).
// Returns +1 (symmetric) or -1 (antisymmetric) under m1 <-> m2.
function exchangePhase(tj, tJ) {
  let phase = 0;
  for (let tM = -tJ; tM <= tJ; tM += 2) {
    for (const [tm1, tm2] of mPairs(tj, tj, tM)) {
      const x = cgExact(tj, tm1, tj, tm2, tJ, tM);
      if (x.sign === 0) continue;
      const y = cgExact(tj, tm2, tj, tm1, tJ, tM);
      const p = sameExact(x, y) ? 1 : sameExact(x, negate(y)) ? -1 : 0;
      if (p === 0 || (phase !== 0 && p !== phase)) throw new Error("no definite symmetry");
      phase = p;
    }
  }
  return phase;
}

// Two nucleons in the same j-shell, |j^2; J, T>
// Total state (jj part) x (isospin part) must be antisymmetric.
function twoNucleonDemo(jStr) {
  const tj = parseSpin(jStr);
  const allowed = { 1: [], 0: [] };
  for (let tT = 0; tT <= 2; tT += 2) {
    const phaseT = exchangePhase(1, tT); // isospin 1/2 x 1/2
    for (let tJ = 0; tJ <= 2 * tj; tJ += 2) {
      if (exchangePhase(tj, tJ) * phaseT === -1) allowed[tT / 2].push(tJ / 2);
    }
  }
  console.log(`\nTwo nucleons in a j = ${jStr} shell:`);
  console.log(`  T = 1 (nn, pp, or pn):  J = ${allowed[1].join(", ")}`);
  console.log(`  T = 0 (pn only):        J = ${allowed[0].join(", ")}`);
}

// Two equivalent electrons (same n, l): LS coupling, spatial x spin antisymmetric
function twoElectronDemo(l) {
  const tl = 2 * l, letters = "SPDFGHIKLMNOQ";
  const terms = [];
  for (let tS = 0; tS <= 2; tS += 2) {
    const phaseS = exchangePhase(1, tS);
    for (let tL = 0; tL <= 2 * tl; tL += 2) {
      if (exchangePhase(tl, tL) * phaseS === -1) terms.push({ L: tL / 2, S: tS / 2 });
    }
  }
  terms.sort((x, y) => x.L - y.L);
  const label = "spdfghi"[l];
  console.log(`\nTwo equivalent ${label} electrons (${label}^2):`);
  console.log("  Terms: " + terms.map(t => `${2 * t.S + 1}${letters[t.L]}`).join(", "));
}

// Float vs exact as j grows
function precisionDemo() {
  console.log("\nFloat vs exact for <j m j -m | j 0>, m = floor(j/2):");
  console.log("     j | exact (decimal)          | float                    |  abs error | exact time");
  for (const j of [1, 5, 10, 20, 30, 40, 50, 60, 80, 100, 150, 200, 300, 500]) {
    const tj = 2 * j, tm = 2 * Math.floor(j / 2);
    const t0 = Date.now();
    const ex = cgExact(tj, tm, tj, -tm, tj, 0);
    const ms = Date.now() - t0;
    const exNum = toNumber(ex);
    const fl = cgFloat(tj, tm, tj, -tm, tj, 0);
    const err = Math.abs(fl - exNum);
    console.log(
      `${String(j).padStart(6)} | ${toDecimal(ex, 20).padEnd(24)} | ` +
      `${fl.toPrecision(17).padEnd(24)} | ${err.toExponential(2).padStart(10)} | ${ms} ms`
    );
  }
}

// ---------------------------------------------------------------------------
// 8. Command line entry point (Node). In a browser, include this file with a
//    <script> tag and call cg("3/2", "1/2", 1, 0, "5/2", "1/2") directly.
// ---------------------------------------------------------------------------

function main() {
  const args = process.argv.slice(2);
  if (args.length === 6) {
    const t = args.map(parseSpin);
    const why = selectionRule(...t);
    const r = cgExact(...t);
    const lbl = `<${args[0]} ${args[1]}, ${args[2]} ${args[3]} | ${args[4]} ${args[5]}>`;
    console.log(lbl);
    if (why) console.log("  = 0   (" + why + ")");
    else {
      console.log("  exact:   " + formatExact(r));
      console.log("  decimal: " + toDecimal(r, 30));
      console.log("  float:   " + cgFloat(...t));
    }
    return;
  }
  runTests();
  twoNucleonDemo("7/2");
  twoNucleonDemo("9/2");
  twoElectronDemo(1);
  twoElectronDemo(2);
  precisionDemo();
}

if (typeof module !== "undefined") {
  module.exports = { cg, cgExact, cgFloat, formatExact, toDecimal, toNumber,
                     parseSpin, selectionRule, exchangePhase, runTests };
  if (typeof require !== "undefined" && require.main === module) main();
}