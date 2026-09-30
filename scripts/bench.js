#!/usr/bin/env node
// Old (BigInt factorials, reference/cg.js algorithm) vs new (prime factorisation,
// Johansson & Forssén) for random <j m1 j m2 | j M>.
//
//   node scripts/bench.js            j = 50, 100, 200, 500, 1000, 2000
//   node scripts/bench.js 100 300    custom j values

import { benchmarkSeries, BENCH_JS } from "../src/core/bench.js";

const js = process.argv.length > 2 ? process.argv.slice(2).map(Number) : BENCH_JS;

const format = (us) => (us < 1000 ? `${us.toFixed(1)} µs` : `${(us / 1000).toFixed(2)} ms`);

const HEADER = "     j | samples |  old cgExact | new cgjjExact | speedup | table init | table size | exact match";

const line = (r) =>
  [
    String(r.j).padStart(6),
    String(r.samples).padStart(7),
    format(r.oldUs).padStart(12),
    format(r.newUs).padStart(13),
    `${r.speedup.toFixed(1)}×`.padStart(7),
    `${r.tableMs.toFixed(1)} ms`.padStart(10),
    `${(r.tableBytes / 1e6).toFixed(1)} MB`.padStart(10),
    r.agree ? "yes" : "NO",
  ].join(" | ");

console.log(`Node ${process.version}, times per coefficient (averaged over random m values)\n`);
console.log(HEADER);
console.log("-".repeat(HEADER.length));
benchmarkSeries(js, { minMs: 500, maxSamples: 300 }, (done, total, row) => console.log(line(row)));
