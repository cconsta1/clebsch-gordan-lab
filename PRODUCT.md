# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary: teachers and lecturers** who teach angular momentum coupling in quantum mechanics. Their job is to show students what the coefficients are, where they come from, and why naive floating-point evaluation fails, using values nobody has to doubt.

When needs conflict, the teacher wins. Two other groups use the lab, but do not outrank teachers:

- **Physics students** who have met the Schrödinger equation and basic linear algebra (the audience of `lesson.md`), usually sent here by a teacher.
- **Working physicists** who need a correct value quickly, or a check on their own code.

## Product Purpose

Compute Clebsch–Gordan coefficients and Wigner 3j symbols exactly, in the browser, and make the result understandable: the exact form, the decimal, the reason for a zero, and the point at which floats stop being meaningful.

Success means a teacher can put any coefficient, table or precision comparison in front of students, trust it, explain it from what the page shows, and take it away as LaTeX or CSV.

## Positioning

Exactness first, explanation second, and both in one place.

- **Exact:** every result is a true closed form (a signed square root of a rational, or n√s/q), computed in integer arithmetic. Every decimal digit shown is correct (truncated, never rounded). Two independent exact engines agree with each other, and the 3j engine agrees with SymPy.
- **Explained:** the lab names the reason for every zero, plots float error against the exact value, and shows how the prime-factorisation method works.

Exact values are the core claim. Explanation is what lets people believe and use them.

## Operating Context

The confirmed settings are:

- projected live in class, driven while talking
- recorded for video (`lesson.md` scripts a lesson of about 58 minutes that ends in an app demo)
- preparing slides, notes and problem sets
- handed to students to open themselves

**Which setting comes first is undecided.** The owner left the choice open. Working assumption, to be revised on real use: when settings conflict, design for **projected live in class**. It is the least forgiving setting (distance, washed-out contrast, no time to hunt for a control), and what works there also works on video.

Materials that go in and out: LaTeX and decimal values by copy, CSV and LaTeX table downloads, and links that restore the current view.

## Capabilities and Constraints

**Current functionality**

- **Calculator:** Clebsch–Gordan and Wigner 3j modes, with values carried across when switching; 1–100 decimal places; a float value with its error; every reason for a zero; the Racah sum behind the value; copy the equation, value or decimal.
- **Full table:** every coefficient for j₁ ⊗ j₂, grouped by M or by J, with CSV and LaTeX export.
- **Precision lab:** float vs exact error chart, a live benchmark of the two exact methods, and a prime-exponent figure.
- **Coupling demos:** two nucleons in a j-shell, two equivalent electrons in LS coupling.
- **Theory:** Racah formula, selection rules, symmetries, 3j symbols, phase convention, references.
- **Command line:** `bin/wigxj.js`.

**Must be preserved**

- Everything runs client-side: no backend, no accounts, no analytics or tracking.
- Minimal dependencies: vanilla JavaScript, a library-free math core in `src/core/`, and KaTeX as the only runtime dependency (for display, never for computing). A design change must not need a UI framework, chart library or other runtime package.

**Limits to design around** (`src/core/limits.js`)

- Single CG coefficient: j up to 5000. Wigner 3j: j up to 3000. CG asks first above 3000; 3j never needs to.
- Full table: j up to 40, warns above 15.
- Precision comparison: j up to 2000.
- Long computations run in a Web Worker and can be cancelled with Esc.

**Terminology and convention**

- Condon–Shortley phases throughout.
- "Exact", "decimal (truncated)" and "float" are three different things and must never be blurred.
- 6j and 9j symbols are not supported.

**Not commitments**

The owner was asked and did not mark these as fixed: keeping the interface in step with the `lesson.md` demo steps, and keeping existing shared links working. Both may change, but say so when a change breaks either one.

## Brand Commitments

- **Voice:** plain and factual. Short, precise sentences, no marketing language.
- The name "Clebsch–Gordan Lab" and the favicon (`public/favicon.svg`) are in use but not fixed.

## Evidence on Hand

- **Correctness:** the test suite in `tests/`, including exact agreement with SymPy on 4,761 3j symbols (`tests/fixtures/wigner3j.json`) and engine-to-engine agreement on all 91,125 cases with j ≤ 4. Figures as stated in `README.md`.
- **Speed:** benchmark table in `README.md` (one run, Node 22, Apple silicon). The new engine is slightly slower at j = 50 and about 36× faster at j = 2000. The Precision lab repeats the benchmark live.
- **Method:** Johansson and Forssén (2016), arXiv:1504.08329. The engine is an independent implementation and does not use WIGXJPF source code. Keep the citation.
- **Teaching content:** the lesson script in `lesson.md` and the Theory tab.
- **Licence:** MIT.
- **Absent, do not invent:** testimonials, usage numbers, institutions or courses using the lab, a recorded video, a public site address.

## Product Principles

1. **Never trade exactness for polish.** No rounding, abbreviation or simplification that could make a value look like something it is not.
2. **Show the reason with the result.** A zero, a limit or a failed float is a teaching moment, not an error state.
3. **Serve the person at the front of the room.** The teacher should be able to reach, show and explain a result without breaking their sentence.
4. **Everything shown can be taken away.** Values and tables should leave as clean LaTeX, CSV or text.
5. **Stay self-contained.** No servers, no tracking, no dependency that is not earned.

## Accessibility & Inclusion

Target: **WCAG 2.2 AA**.

Existing practices to keep: skip link, ARIA labelling and live regions, keyboard operation (including Esc to cancel), reduced-motion support, light and dark themes, and chart series colours checked for colour-vision deficiency.
