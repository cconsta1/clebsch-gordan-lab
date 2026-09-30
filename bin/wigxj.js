#!/usr/bin/env node
// Wigner 3j symbols and Clebsch-Gordan coefficients from the command line,
// with the argument syntax of WIGXJPF's command line tool:
//
//   node bin/wigxj.js --3j=1.5,1.5,1,1.5,-0.5,-1     (j1,j2,j3,m1,m2,m3)
//   node bin/wigxj.js --cg=1.5,0.5,1,0,2.5,0.5       (j1,m1,j2,m2,J,M)
//
// Values may be written 1.5 or 3/2. There is no size cap here, only a warning.

import { parseSpin } from "../src/core/spin.js";
import { formatExact } from "../src/core/format.js";
import { wig3jjExact, cgjjExact, wig3jjStages, wigTableInit, tableBytes } from "../src/core/wigxj/api.js";
import { toDouble, toText, toSignPQ, toDecimal, isHugeResult } from "../src/core/wigxj/result.js";
import { estimateTableBytes } from "../src/core/wigxj/factTable.js";
import { largestFactorial } from "../src/core/wigxj/threej.js";

const USAGE = `usage: node bin/wigxj.js --3j=j1,j2,j3,m1,m2,m3
       node bin/wigxj.js --cg=j1,m1,j2,m2,J,M
values: integers or half-integers, e.g. 1.5 or 3/2`;

const WARN_TABLE_BYTES = 1e9;

const fail = (message) => {
  console.error(`${message}\n\n${USAGE}`);
  process.exit(1);
};

// "--3j=1.5,1.5,1,..." -> { kind: "3j", t: [3, 3, 2, ...] }
const parseArgs = (argv) => {
  const match = argv.length === 1 && argv[0].match(/^--(3j|cg)=(.+)$/);
  if (!match) fail("expected exactly one --3j=... or --cg=... argument");
  const values = match[2].split(",");
  if (values.length !== 6) fail(`expected 6 values, got ${values.length}`);
  try {
    return { kind: match[1], t: values.map((v) => parseSpin(v)) };
  } catch (err) {
    return fail(err.message);
  }
};

const half = (t) => (t % 2 === 0 ? String(t / 2) : `${t}/2`);

// 3j arguments behind a CG coefficient: (j1 j2 J; m1 m2 -M)
const threeJArgs = ({ kind, t }) => (kind === "3j" ? t : [t[0], t[2], t[4], t[1], t[3], -t[5]]);

const label = ({ kind, t }) =>
  kind === "3j"
    ? `(${t.slice(0, 3).map(half).join(" ")}; ${t.slice(3).map(half).join(" ")})`
    : `<${half(t[0])} ${half(t[1])}, ${half(t[2])} ${half(t[3])} | ${half(t[4])} ${half(t[5])}>`;

const warnIfLarge = (t3) => {
  const bytes = estimateTableBytes(largestFactorial(t3));
  if (bytes > WARN_TABLE_BYTES) console.error(`warning: the factorial table needs about ${(bytes / 1e9).toFixed(1)} GB`);
};

const timed = (fn) => {
  const start = performance.now();
  const value = fn();
  return [value, performance.now() - start];
};

const exactLines = (r) =>
  isHugeResult(r)
    ? [`  exact    n √s / q with ${r.n.toString().length}, ${r.s.toString().length}, ${r.q.toString().length} digits`]
    : [`  exact    ${toText(r)}`, `  as root  ${formatExact(toSignPQ(r))}`];

const report = (input) => {
  const t3 = threeJArgs(input);
  warnIfLarge(t3);
  const [, tableMs] = timed(() => wigTableInit(Math.max(...t3.slice(0, 3))));
  const [r, ms] = timed(() => (input.kind === "3j" ? wig3jjExact(...input.t) : cgjjExact(...input.t)));
  const zero = r.n === 0n ? wig3jjStages(...t3).zero : null;
  console.log(label(input));
  console.log(`  value    ${toDouble(r)}`);
  if (zero) console.log(`  zero     ${zero.title}: ${zero.detail}`);
  else [...exactLines(r), `  decimal  ${toDecimal(r, 30)}  (30 digits, truncated)`].forEach((l) => console.log(l));
  console.log(`  time     ${ms.toFixed(3)} ms  (factorial table: ${tableMs.toFixed(3)} ms, ${(tableBytes() / 1e6).toFixed(1)} MB)`);
};

report(parseArgs(process.argv.slice(2)));
