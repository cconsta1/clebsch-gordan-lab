// Full coupling table for j1 x j2, grouped like the PDG / textbook tables:
// one block per M, rows (m1, m2) with m1 descending, columns J descending.

import { cgExact } from "./cg.js";
import { mPairs, spinToString } from "./spin.js";
import { formatExact, decimalForm, toLatex, spinLatex } from "./format.js";

// [from, from-2, ..., to]
const descending = (from, to) => {
  const out = [];
  for (let x = from; x >= to; x -= 2) out.push(x);
  return out;
};

export const allowedJs = (tj1, tj2) => descending(tj1 + tj2, Math.abs(tj1 - tj2));

export const allMs = (tj1, tj2) => descending(tj1 + tj2, -(tj1 + tj2));

// coefficient(tj1, tm1, tj2, tm2, tJ, tM) returns { sign, p, q }; the reference
// cgExact by default, or the prime-factorisation engine (same exact results)
export const buildBlock = (tj1, tj2, tM, coefficient = cgExact) => {
  const Js = allowedJs(tj1, tj2).filter((tJ) => tJ >= Math.abs(tM));
  const rows = mPairs(tj1, tj2, tM).reverse().map(([tm1, tm2]) => ({
    tm1,
    tm2,
    values: Js.map((tJ) => coefficient(tj1, tm1, tj2, tm2, tJ, tM)),
  }));
  return { tM, Js, rows };
};

export const buildTable = (tj1, tj2, onProgress = () => {}, coefficient = cgExact) => {
  const Ms = allMs(tj1, tj2);
  const blocks = Ms.map((tM, index) => {
    const block = buildBlock(tj1, tj2, tM, coefficient);
    onProgress(index + 1, Ms.length);
    return block;
  });
  return { tj1, tj2, blocks };
};

export const countCells = (table) =>
  table.blocks.reduce((sum, block) => sum + block.rows.length * block.Js.length, 0);

// One record per coefficient: { tm1, tm2, tJ, tM, value }
export const flattenTable = (table) =>
  table.blocks.flatMap(({ tM, Js, rows }) =>
    rows.flatMap(({ tm1, tm2, values }) =>
      Js.map((tJ, index) => ({ tm1, tm2, tJ, tM, value: values[index] }))));

// "By J" view: each |J M> as a list of nonzero terms c |m1 m2>
export const groupByJ = (table) =>
  allowedJs(table.tj1, table.tj2).map((tJ) => ({
    tJ,
    states: table.blocks
      .filter(({ tM }) => Math.abs(tM) <= tJ)
      .map(({ tM, Js, rows }) => {
        const col = Js.indexOf(tJ);
        const terms = rows
          .map(({ tm1, tm2, values }) => ({ tm1, tm2, value: values[col] }))
          .filter(({ value }) => value.sign !== 0);
        return { tM, terms };
      }),
  }));

// |J M> = c1 |m1>|m2> + c2 |m1'>|m2'> + ... as LaTeX
const coupledKet = (tJ, tM) => `|${spinLatex(tJ)},\\,${spinLatex(tM)}\\rangle`;

const productKet = (tm1, tm2) => `|${spinLatex(tm1)}\\rangle|${spinLatex(tm2)}\\rangle`;

const termLatex = ({ tm1, tm2, value }, index, style) => {
  const magnitude = toLatex({ ...value, sign: 1 }, style);
  const coefficient = magnitude === "1" ? "" : magnitude + "\\,";
  const sign = value.sign < 0 ? "- " : index > 0 ? "+ " : "";
  return `${sign}${coefficient}${productKet(tm1, tm2)}`;
};

export const stateExpansionLatex = (tJ, tM, terms, style = "frac") =>
  `${coupledKet(tJ, tM)} = ` + terms.map((term, i) => termLatex(term, i, style)).join(" ");

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

const CSV_HEADER = "j1,m1,j2,m2,J,M,sign,p,q,exact,decimal";

const csvQuote = (s) => `"${String(s).replace(/"/g, '""')}"`;

export const tableToCsv = (table, digits = 20) => {
  const j1 = spinToString(table.tj1), j2 = spinToString(table.tj2);
  const lines = flattenTable(table).map(({ tm1, tm2, tJ, tM, value }) =>
    [j1, spinToString(tm1), j2, spinToString(tm2), spinToString(tJ), spinToString(tM),
      value.sign, value.p, value.q, csvQuote(formatExact(value, Infinity)), decimalForm(value, digits).text].join(","));
  return [CSV_HEADER, ...lines].join("\n") + "\n";
};

const latexHeader = (tM, Js) => [
  `\\multicolumn{${Js.length + 2}}{c}{$M = ${spinLatex(tM)}$} \\\\`,
  `$m_1$ & $m_2$ & ` + Js.map((tJ) => `$J = ${spinLatex(tJ)}$`).join(" & ") + " \\\\ \\hline",
].join("\n");

const latexRow = ({ tm1, tm2, values }, style) =>
  `$${spinLatex(tm1)}$ & $${spinLatex(tm2)}$ & ` +
  values.map((v) => `$${toLatex(v, style)}$`).join(" & ") + " \\\\";

const latexBlock = ({ tM, Js, rows }, style) => [
  `% M = ${spinToString(tM)}`,
  `\\begin{tabular}{rr|${"c".repeat(Js.length)}}`,
  latexHeader(tM, Js),
  ...rows.map((row) => latexRow(row, style)),
  "\\end{tabular}",
].join("\n");

export const tableToLatex = (table, style = "frac") => {
  const title = `% Clebsch-Gordan coefficients <j1 m1 j2 m2 | J M>, ` +
    `j1 = ${spinToString(table.tj1)}, j2 = ${spinToString(table.tj2)} (Condon-Shortley phases)`;
  const blocks = table.blocks.map((block) => latexBlock(block, style));
  return [title, ...blocks].join("\n\n") + "\n";
};
