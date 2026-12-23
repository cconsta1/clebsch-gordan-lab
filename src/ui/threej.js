// Wigner 3j calculator: what is specific to (j1 j2 j3; m1 m2 m3).

import { $ } from "./dom.js";
import { renderTex } from "./tex.js";
import { saveSection } from "./urlSync.js";
import { initCoefficientForm, nameIfLong } from "./coefficientForm.js";
import { threeJSymbolLatex, braketLatex } from "../core/format.js";
import { WIGXJ_MAX_J } from "../core/limits.js";

const J_SPEC = { nonNegative: true, maxJ: WIGXJ_MAX_J };
const M_SPEC = { maxJ: WIGXJ_MAX_J };
const SYMBOL = "\\begin{pmatrix} j_1 & j_2 & j_3 \\\\ m_1 & m_2 & m_3 \\end{pmatrix}";
const CG_RELATION = `\\langle j_1 m_1\\, j_2 m_2 | j_3, {-m_3}\\rangle = (-1)^{j_1-j_2-m_3}\\sqrt{2j_3+1}\\,${SYMBOL}`;

const longTex = ({ n, s, q }) => {
  const root = s === 1n ? "" : `\\sqrt{${nameIfLong(s, "s")}}`;
  const N = nameIfLong(n, "n"), Q = nameIfLong(q, "q");
  const front = Q === "1" ? (N === "1" && root ? "" : N) : `\\frac{${N}}{${Q}}`;
  return `${n < 0n ? "-" : ""}${front}${root}`;
};

const isOddPhase = ([tj1, , tj2, , , tM]) => Math.abs((tj1 - tj2 + tM) / 2) % 2 === 1;

// The equivalent Clebsch-Gordan coefficient, under a checkbox
const createCgPanel = () => {
  const toggle = $("#w3j-show-cg"), panel = $("#w3j-cg");
  const render = (result) => {
    panel.hidden = !toggle.checked;
    if (panel.hidden || !result) return;
    const { cg } = result;
    renderTex($("#w3j-cg-relation"), CG_RELATION);
    renderTex($("#w3j-cg-value"), `\\displaystyle ${cgTex(cg, cg.huge ? longTex(cg.r) : cg.latex[texStyle()])}`);
    $("#w3j-cg-decimal").textContent = cg.decimal.text;
  };
  return { toggle, render };
};

const texStyle = () => $("#w3j-form").elements.tex.value;

const cgTex = (cg, value) => `${braketLatex(cg.t)} = ${value}`;

export const initThreeJ = (initial) => {
  const cgPanel = createCgPanel();
  return initCoefficientForm({
    id: "w3j",
    section: "w3j",
    job: "threej",
    fields: ["j1", "j2", "j3", "m1", "m2", "m3"],
    names: { j1: "j₁", j2: "j₂", j3: "j₃", m1: "m₁", m2: "m₂", m3: "m₃" },
    specs: { j1: J_SPEC, j2: J_SPEC, j3: J_SPEC, m1: M_SPEC, m2: M_SPEC, m3: M_SPEC },
    defaultTex: "nsq",
    symbol3j: true,
    genericLhs: SYMBOL,
    lhs: threeJSymbolLatex,
    parts: ({ n, s, q }) => ({ n, s, q }),
    longTex,
    resultTex: (t) => `(\\,\\cdots) = ${isOddPhase(t) ? "-" : ""}\\sqrt{A}\\;S`,
    ranges: ({ j1, j2, j3 }) => ({
      j3: j1 === undefined || j2 === undefined ? null : [Math.abs(j1 - j2), j1 + j2],
      m1: j1 === undefined ? null : [-j1, j1],
      m2: j2 === undefined ? null : [-j2, j2],
      m3: j3 === undefined ? null : [-j3, j3],
    }),
    // <j1 m1 j2 m2 | J M> has j3 = J and m3 = -M (+ 0 turns -0 into 0)
    toCg: ([tj1, tj2, tj3, tm1, tm2, tm3]) => [tj1, tm1, tj2, tm2, tj3, -tm3 + 0],
    fromCg: ([tj1, tm1, tj2, tm2, tJ, tM]) => [tj1, tj2, tJ, tm1, tm2, -tM + 0],
    onFill: ({ cg }) => {
      if (cg !== undefined) cgPanel.toggle.checked = cg === "1";
    },
    renderExtra: (result) => {
      $("#w3j-double").textContent = String(result.double);
      cgPanel.render(result);
    },
    bindExtra: ({ copyOn, latest }) => {
      cgPanel.toggle.addEventListener("change", () => {
        saveSection("w3j", { cg: cgPanel.toggle.checked ? "1" : "0" });
        cgPanel.render(latest());
      });
      copyOn("copy-cg", ({ cg }) => cgTex(cg, cg.latex[texStyle()]));
    },
  }, initial);
};
