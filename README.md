# Clebsch–Gordan Lab

Exact Clebsch–Gordan coefficients and Wigner 3j symbols in the browser, library-free (BigInt
only). Everything runs client-side; there is no backend. There are two exact engines:

- **Reference engine** (`src/core/cg.js`): the Racah-formula implementation from `reference/cg.js`
  (BigInt factorials), ported to ES modules without changing the algorithm.
- **Prime-factorisation engine** (`src/core/wigxj/`): an independent JavaScript implementation of the
  method of Johansson & Forssén (see [Citation](#citation)), for 3j symbols and CG coefficients.
  Factorials are stored as prime-exponent tuples and every result has the exact form n√s/q. It
  gives the same exact results as the reference and is 7× faster at j = 200 and about 36× faster at
  j = 2000 (see [Benchmark](#benchmark)).

The site:

- **Calculator**, with a switch between two notations. Switching carries the values across
  (j₃ = J, m₃ = −M), so the same coupling appears in the other form.
  - *Clebsch–Gordan*: ⟨j₁ m₁ j₂ m₂ | J M⟩ as an exact surd (KaTeX). It uses the prime-factorisation
    engine up to j = 3000 and the reference engine above that (up to 5000).
  - *Wigner 3j*: (j₁ j₂ j₃; m₁ m₂ m₃) in n√s/q form, the double (six roundings at most), and an option
    to show the equivalent CG coefficient. j is capped at 3000 because of the factorial table size.
  - Both show a truncated decimal to 1–100 places (in scientific form when every place would be 0),
    the naive float with its error and number of correct digits, every reason for a zero, and the
    Racah sum behind the value ("Why this value?").
  - Copy the whole equation or only the value as LaTeX, or the decimal.
  - Inputs accept `3/2`, `1.5`, `1½` and a pasted `−`. The arrow keys step a value by 1, or by ½ with
    Shift.
- **Full table**: every coefficient for j₁ ⊗ j₂, grouped by M (textbook blocks) or by J
  (state expansions). Export as CSV or LaTeX.
- **Precision lab**:
  - float vs exact error as j grows, on a log-scale SVG chart (this reproduces `precisionDemo()`);
  - a live old-vs-new benchmark;
  - a "how it works" figure: 12! and 12!/(5! 7!) as prime-exponent bars.
- **Coupling demos**: allowed J for two nucleons in a j-shell (T = 0, 1) and LS terms
  for two equivalent electrons, both derived from `exchangePhase`.
- **Theory**: the Racah formula, selection rules, symmetry relations, 3j symbols, the
  Condon–Shortley convention, and references.

## Tech stack

A static, fully client-side site: no backend, no database, no environment variables.

| Part | What is used | Notes |
|---|---|---|
| Language | Vanilla JavaScript (ES modules) | No TypeScript, no UI framework; arrow functions and small modules |
| Math core | Plain JavaScript + `BigInt` | Library-free; `src/core/` has no dependencies at all |
| Background work | Web Workers | Heavy computations run off the main thread |
| Build tool / dev server | [Vite](https://vite.dev) 8 | `npm run dev`, `npm run build` → static files in `dist/` |
| Styling | [Tailwind CSS](https://tailwindcss.com) v4 | Via `@tailwindcss/vite`; light and dark themes from CSS variables |
| Math display | [KaTeX](https://katex.org) | Rendering formulas only, never for computing |
| Charts | Hand-written SVG | No chart library |
| Tests | [Vitest](https://vitest.dev) 5 | 151 tests; plus a SymPy fixture generator in Python (optional) |
| Runtime requirement | Node.js ≥ 22.12 | Set in `package.json` `engines` |
| Hosting | Vercel (or GitHub Pages) | Any static host works: it's just `dist/` |

## Run it

Requires Node 22.12 or newer (Vitest 5 needs it; developed on Node 22.20).

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build and a local preview of it:

```bash
npm run build      # outputs dist/
npm run preview    # http://localhost:4173
```

## Test it

```bash
npm test           # run once
npm run test:watch # re-run on save
```

The suite has 151 tests in `tests/` (plus one skipped placeholder for the paper's j = 50,000 symbol,
which needed 19 GB in C):

| File | What it checks |
|---|---|
| `cg.test.js` | Port of `runTests()`: textbook values, completeness, exchange and reflection symmetry, float agreement, orthogonality (the same 27,881 checks as the reference), plus the Condon–Shortley sign rule |
| `reference.test.js` | Loads `reference/cg.js` and asserts the port gives **identical** results: the same `{sign, p, q}` for every case with j ≤ 4 and every precision-demo case up to j = 500, bit-identical `cgFloat`, and the same `parseSpin` quirks |
| `wigxj/paper.test.js` | The paper's 3j values (Table II) and −1/√10, each within 6 machine epsilons of the exact value |
| `wigxj/tableI.test.js` | The paper's Table I, stage by stage: term tuples, common factor (1,2,1,1), reduced terms, integers 1/−64/36, sum −27, the Δ root, 1/630. Plus a 3j symbol traced the same way |
| `wigxj/fixture.test.js` | Exact agreement with SymPy on 4,761 symbols (all with 2j ≤ 8, 300 random up to 2j = 200, 10 around 2j = 1000), and the 6ε bound on every one |
| `wigxj/cgAgreement.test.js` | `cgjjExact` equals the reference `cgExact` exactly: all 91,125 cases with j ≤ 4 (zeros included) and 300 random ones up to j = 100 |
| `wigxj/symmetry.test.js` | Column permutations, m → −m, orthogonality |
| `wigxj/modules.test.js`, `result.test.js`, `bench.test.js` | Sieve, factorisation, the factorial table (against Legendre's formula), tuple operations, overflow-free `toDouble`, zero reasons, the benchmark core |
| `floatCheck.test.js`, `racahSteps.test.js` | The float error and correct-digit count against the exact value; the Racah steps shown under "Why this value?" |
| `format`, `parse`, `explain`, `table`, `coupling`, `precision`, `urlState`, `jobs` | The pure modules the UI is built on |

Run `npm test` after any refactor of `src/core/`. `reference.test.js` and `wigxj/cgAgreement.test.js`
are what prove the algorithms agree.

### The SymPy fixture

`tests/fixtures/wigner3j.json` is generated by `scripts/make_reference.py` with SymPy's exact
`wigner_3j`. The random part is seeded, so reruns give the same file:

```bash
pip install sympy
npm run fixtures          # python3 scripts/make_reference.py
```

If the file is missing, `fixture.test.js` is skipped and the rest of the suite still runs.

## Command line

`bin/wigxj.js` takes WIGXJPF-style arguments (values as `1.5` or `3/2`). It has no size cap; it only
warns when the factorial table would pass 1 GB.

```bash
node bin/wigxj.js --3j=1.5,1.5,1,1.5,-0.5,-1     # (j1 j2 j3; m1 m2 m3)
node bin/wigxj.js --cg=1.5,0.5,1,0,2.5,0.5       # <j1 m1, j2 m2 | J M>
```

```
(3/2 3/2 1; 3/2 -1/2 -1)
  value    -0.31622776601683794
  exact    -1/10 √10
  as root  -√(1/10)
  decimal  -0.316227766016837933199889354443  (30 digits, truncated)
  time     0.355 ms  (factorial table: 0.533 ms, 0.0 MB)
```

For a zero it prints the reason instead, and for huge values it prints the digit counts of n, s and q.

## Benchmark

```bash
npm run bench              # j = 50, 100, 200, 500, 1000, 2000
node scripts/bench.js 300  # custom j values
```

Time per coefficient ⟨j m₁ j m₂ | j M⟩ over random m, on the same cases for both methods (Node 22,
Apple silicon, one run). The last column checks that every result is identical:

|      j | old (BigInt factorials) | new (prime factorisation) | speedup | factorial table | identical |
|-------:|------------------------:|--------------------------:|--------:|----------------:|:---------:|
|     50 |                  25.7 µs |                   30.3 µs |    0.8× |          0.0 MB | yes |
|    100 |                   128 µs |                   38.9 µs |    3.3× |          0.0 MB | yes |
|    200 |                   773 µs |                    105 µs |    7.4× |          0.2 MB | yes |
|    500 |                  8.91 ms |                    490 µs |     18× |          0.8 MB | yes |
|   1000 |                  66.3 ms |                   2.67 ms |     25× |          2.8 MB | yes |
|   2000 |                   390 ms |                   10.9 ms |     36× |         10.1 MB | yes |

At small j the new method is slightly slower in JavaScript: turning prime tuples into BigInts costs
more than V8's direct small-BigInt arithmetic. The Precision lab runs the same benchmark live in
your browser.

## Deploy to Vercel

Vercel detects Vite automatically. The settings it should show:

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Install command | `npm install` (uses `package-lock.json`) |
| Build command | `npm run build` (or `npm test && npm run build` to block deploys when a test fails) |
| Output directory | `dist` |
| Node.js version | 22.x (taken from `engines` in `package.json`) |

With the GitHub integration, every push to `main` deploys to production. Every other branch gets a
preview URL.

## Deploy to GitHub Pages (alternative)

GitHub Pages on a **private** repository needs a paid GitHub plan. If you deploy with Vercel instead,
delete `.github/workflows/deploy.yml` so its deploy step doesn't fail on every push.

The build uses relative paths (`base: "./"` in `vite.config.js`), so it works under any
`https://<user>.github.io/<repo>/` path without configuration.

**Option A: GitHub Actions (recommended).** `.github/workflows/deploy.yml` installs
dependencies, runs the tests, builds, and publishes `dist/` on every push to `main`.

1. Push the repository to GitHub:
   ```bash
   git add -A
   git commit -m "Clebsch-Gordan Lab"
   git branch -M main
   git remote add origin git@github.com:<user>/<repo>.git
   git push -u origin main
   ```
2. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow runs on the push; the site URL appears in the run summary. A failing test blocks the deploy.

**Option B: manual, from your machine**, publishing `dist/` to a `gh-pages` branch:

```bash
npm run build
npx gh-pages -d dist
```

Then set **Settings → Pages → Source** to **Deploy from a branch**, branch `gh-pages`, folder `/ (root)`.

## Project layout

```
src/
  core/            pure logic, no DOM; everything here is unit-tested
    bigint.js      fact, factRatio, gcd, isqrt              (reference section 1)
    spin.js        parseSpin, selectionRule, mPairs         (reference section 2)
    cg.js          cgExact, cgFloat, racahArgs, cg          (reference sections 3, 5)
    format.js      formatExact, toDecimal, toLatex, spin labels (reference section 4 + LaTeX)
    coupling.js    exchangePhase, twoNucleonStates, twoElectronTerms (reference section 7)
    precision.js   precision series (reference precisionDemo)
    explain.js     why a coefficient is zero, and which fields caused it
    floatCheck.js  error and correct digits of a float, measured against the exact value
    racahSteps.js  the terms of the Racah sum, for "Why this value?"
    parse.js       strict input validation for the UI
    table.js       full table, grouping, CSV and LaTeX export
    logScale.js    log-axis math for the chart
    urlState.js    app state <-> query string
    limits.js      size limits (warning and hard cap), with the timings behind them
    random.js      seeded PRNG (benchmark and tests)
    bench.js       old-vs-new timing, shared by scripts/bench.js and the precision lab
    wigxj/         prime-factorisation engine (Johansson & Forssén), 3j and CG only
      primes.js      sieve of Eratosthenes
      factorise.js   factorisations of a range, by walking multiples of prime powers (no trial division)
      factTable.js   n! as prime-exponent rows; jagged Int32Array, grows on demand
      pexp.js        tuple operations: add, subtract, min, splitRoot, toBigInt by repeated squaring
      triangle.js    Δ(a, b, c) as a tuple
      sum.js         the alternating sum: term tuples (stepped with k), common factor, exact BigInt sum
      zeros.js       trivial-zero rules and accidental-zero explanations
      threej.js      the 3j Racah formula assembled from the pieces; threeJStages exposes each stage
      result.js      { n, s, q }: toDouble (overflow-free, ≤ 6 roundings), toDecimal, toLatex, toSignPQ
      api.js         wig3jj, wig3jjExact, cgjj, cgjjExact, wigTableInit (WIGXJPF names, doubled arguments)
      demo.js        data for the "how it works" bars
  worker/
    jobs.js        the heavy computations, as pure functions (testable in Node)
    cg.worker.js   Web Worker entry: messaging only
    client.js      promise wrapper; starting a job cancels the previous one
  ui/              DOM code, one file per feature
    coefficientForm.js             shared form logic for the two calculators
    calculator.js  threej.js       what differs between Clebsch–Gordan and 3j
    calcMode.js    table.js + tableRender.js  coupling.js
    precision.js + chart.js  benchmark.js + benchChart.js + primeBars.js
    dom.js  tex.js  status.js  tabs.js  theme.js  urlSync.js
  main.js          wires features to tabs, theme and URL
  style.css        Tailwind + color tokens (light and dark)
bin/wigxj.js       command line tool
scripts/           bench.js, make_reference.py (SymPy fixture)
index.html         page shell, including the static Theory text
reference/cg.js    original implementation (do not edit)
reference/*.pdf    papers for local reading; ignored by git, not redistributed
```

## Conventions and debugging notes

- **Doubled integers.** All angular momenta are stored doubled: j = 3/2 is `3`, m = −1/2 is `-1`.
  This covers every `t`-prefixed variable (`tj1`, `tM`, ...). Convert with `parseSpin("3/2") === 3`
  and `spinToString(3) === "3/2"`.
- **Exact results.** The reference engine returns `{ sign, p, q }`, meaning `sign * sqrt(p / q)`.
  The wigxj engine returns `{ n, s, q }`, meaning `n * sqrt(s) / q` with `s` square-free and
  `gcd(n, q) = 1`, which makes it unique. `toSignPQ()` converts between the two, and the worker uses
  it so the CG calculator, tables and exports are unchanged.
- **Inspect every stage of a 3j symbol** (term tuples, common factor, reduced integers, sum, root tuple):
  ```bash
  node -e 'import("./src/core/wigxj/api.js").then(({ wig3jjStages }) =>
    console.dir(wig3jjStages(3, 3, 2, 3, -1, -2), { depth: 4 }))'
  ```
- **Try the core without the browser.** Every job the worker runs can be called in Node:
  ```bash
  node -e 'import("./src/worker/jobs.js").then(({ runJob }) =>
    console.log(runJob("coefficient", { t: [3, 1, 2, 0, 5, 1], digits: 20 })))'
  ```
- **Workers.** Each feature (calculator, table, precision, each coupling demo) has its own
  worker, so a long table build never blocks the calculator. A BigInt loop can't be interrupted, so
  Cancel (or `Esc`) terminates the worker; a fresh one starts on the next request.
- **Size limits** live in `src/core/limits.js`. The app asks before computing a CG coefficient
  above j = 3000 (j = 5000 takes roughly 10 s) or a full table above j = 15 (j₁ = j₂ = 40 takes about
  3.5 s).
- **Shareable URLs.** Inputs are written to the query string, e.g.
  `?tab=table&t.j1=3/2&t.j2=1`. Only values that differ from the defaults appear.
  Examples, tab changes and notation changes add a history entry, so Back undoes them.
- **Float values at large j depend on the engine.** The naive float result at large j is
  pure rounding noise, and it differs between Node and Chrome (their `Math.log` differs in the
  last bit). This is why `reference.test.js` compares floats in Node only. The exact results are
  identical everywhere.
- **Factorial table memory.** The wigxj table is jagged (row n! only stores primes ≤ n): about
  2.8 MB at j = 1000, 10 MB at j = 2000, 21.5 MB at j = 3000 and 56 MB at j = 5000. It warns in the
  console above 64 MB.

## Citation

The prime-factorisation engine follows:

> H. T. Johansson and C. Forssén, *Fast and accurate evaluation of Wigner 3j, 6j, and 9j symbols
> using prime factorisation and multi-word integer arithmetic*, SIAM J. Sci. Comput. **38** (2016)
> A376, [arXiv:1504.08329](https://arxiv.org/abs/1504.08329).

This is an independent JavaScript implementation of the method described in the paper (3j and CG
only, no 6j or 9j). It does not use or copy the WIGXJPF source code. The paper itself is not
included in this repository.
