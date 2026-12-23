// HTML builders for the full table. They return strings (fast for thousands of
// cells). Every value comes from our own computation, so there is nothing to escape.

import { texToHtml } from "./tex.js";
import { formatExact, approxNumber, toLatex, spinLatex, spinText, isHuge } from "../core/format.js";
import { stateExpansionLatex } from "../core/table.js";

const MINUS = "−";

// 6 significant digits, scientific below 1e-3 so small values stay readable
const shortNumber = (x) => (x !== 0 && Math.abs(x) < 1e-3 ? x.toExponential(5) : x.toPrecision(6));

// Plain-text cell: exact form when short, otherwise an approximation
const plainValue = (value) =>
  (isHuge(value, 24) ? `≈ ${shortNumber(approxNumber(value))}` : formatExact(value)).replace("-", MINUS);

const cellHtml = (value, useTex) => {
  const title = `title="${approxNumber(value).toPrecision(12)}"`;
  const body = useTex ? texToHtml(toLatex(value)) : plainValue(value);
  return `<td ${title}>${body}</td>`;
};

const spinLabel = (name, t, useTex) =>
  useTex ? texToHtml(`${name} = ${spinLatex(t)}`) : `${name} = ${spinText(t)}`;

const symbol = (tex, plain, useTex) => (useTex ? texToHtml(tex) : plain);

const headerHtml = (Js, useTex) =>
  `<thead><tr><th>${symbol("m_1", "m₁", useTex)}</th><th class="sep">${symbol("m_2", "m₂", useTex)}</th>` +
  Js.map((tJ) => `<th>${spinLabel("J", tJ, useTex)}</th>`).join("") + `</tr></thead>`;

const rowHtml = ({ tm1, tm2, values }, useTex) =>
  `<tr><td class="m">${spinText(tm1)}</td><td class="m sep">${spinText(tm2)}</td>` +
  values.map((v) => cellHtml(v, useTex)).join("") + `</tr>`;

// One textbook block: rows (m1, m2), columns J, for a fixed M
export const blockHtml = ({ tM, Js, rows }, useTex) =>
  `<div class="cg-block max-w-full overflow-x-auto"><table>` +
  `<caption>${spinLabel("M", tM, useTex)}</caption>` +
  headerHtml(Js, useTex) +
  `<tbody>${rows.map((row) => rowHtml(row, useTex)).join("")}</tbody></table></div>`;

// Plain-text version of |J M> = sum c |m1>|m2>
const expansionText = (tJ, tM, terms) =>
  `|${spinText(tJ)}, ${spinText(tM)}⟩ = ` +
  terms.map(({ tm1, tm2, value }, i) => {
    const sign = value.sign < 0 ? `${MINUS} ` : i > 0 ? "+ " : "";
    return `${sign}${plainValue({ ...value, sign: 1 })} |${spinText(tm1)}⟩|${spinText(tm2)}⟩`;
  }).join(" ");

const stateHtml = ({ tM, terms }, tJ, useTex) =>
  `<div class="overflow-x-auto py-0.5">` +
  (useTex ? texToHtml(stateExpansionLatex(tJ, tM, terms)) : `<span class="font-mono text-sm">${expansionText(tJ, tM, terms)}</span>`) +
  `</div>`;

// All |J M> states for one J
export const stateGroupHtml = ({ tJ, states }, useTex) =>
  `<section class="state-group"><h3>${spinLabel("J", tJ, useTex)}</h3>` +
  states.map((state) => stateHtml(state, tJ, useTex)).join("") + `</section>`;

export const groupLabel = (group, mode) =>
  mode === "m" ? `M = ${spinText(group.tM)}` : `J = ${spinText(group.tJ)}`;
