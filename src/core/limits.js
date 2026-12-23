// Size limits, chosen from measured timings (Node 22, Apple silicon):
//   single coefficient  prime factorisation, j = 3000: under 0.1 s
//                       BigInt factorials,   j = 5000: about 8 s
//   full table          j1 = j2 = 20: 0.15 s,  j1 = j2 = 40: 3.5 s
//   nucleon demo        j = 41/2: 0.3 s
// Above a WARN value the app asks before computing; MAX is a hard cap.

export const SINGLE_MAX_J = 5000;

export const TABLE_WARN_J = 15;
export const TABLE_MAX_J = 40;

export const NUCLEON_MAX_TWICE_J = 41; // j = 41/2
export const ELECTRON_MAX_L = 6; // s, p, d, f, g, h, i

export const PRECISION_MAX_J = 2000;

// Prime-factorisation engine (src/core/wigxj). The limit is memory: the jagged
// factorial table needs ~2.8 MB at j = 1000 and ~21.5 MB at j = 3000 (3j symbols).
// Above WIGXJ_MAX_J the CG calculator falls back to the reference cgExact, which is
// slow enough at that size that the app asks first.
export const WIGXJ_MAX_J = 3000;

// Browser benchmark (precision lab)
export const BENCH_MIN_MS = 200;
export const BENCH_MAX_SAMPLES = 100;

export const DIGITS_MIN = 1;
export const DIGITS_MAX = 100;
export const DIGITS_DEFAULT = 20;

// Rendering limits for the full table
export const TABLE_KATEX_MAX_CELLS = 1000; // above this, plain text cells
export const TABLE_ALL_BLOCKS_MAX_CELLS = 4000; // above this, show one block at a time
