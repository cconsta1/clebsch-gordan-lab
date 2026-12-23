// Clebsch-Gordan calculator: what is specific to <j1 m1, j2 m2 | J M>.

import { initCoefficientForm, nameIfLong } from "./coefficientForm.js";
import { braketLatex } from "../core/format.js";
import { SINGLE_MAX_J, WIGXJ_MAX_J } from "../core/limits.js";

const J_SPEC = { nonNegative: true, maxJ: SINGLE_MAX_J };
const M_SPEC = { maxJ: SINGLE_MAX_J };

const CONFIG = {
  id: "calc",
  section: "calc",
  job: "coefficient",
  fields: ["j1", "m1", "j2", "m2", "J", "M"],
  names: { j1: "j₁", m1: "m₁", j2: "j₂", m2: "m₂", J: "J", M: "M" },
  specs: { j1: J_SPEC, m1: M_SPEC, j2: J_SPEC, m2: M_SPEC, J: J_SPEC, M: M_SPEC },
  defaultTex: "frac",
  symbol3j: false,
  genericLhs: "\\langle j_1\\;m_1,\\;j_2\\;m_2 \\,|\\, J\\;M \\rangle",
  lhs: braketLatex,
  parts: ({ p, q }) => ({ p, q }),
  longTex: ({ sign, p, q }) => `${sign < 0 ? "-" : ""}\\sqrt{${nameIfLong(p, "p")}/${nameIfLong(q, "q")}}`,
  resultTex: () => "\\langle\\,\\cdots\\rangle = \\sqrt{A}\\;S",
  ranges: ({ j1, j2, J }) => ({
    m1: j1 === undefined ? null : [-j1, j1],
    m2: j2 === undefined ? null : [-j2, j2],
    J: j1 === undefined || j2 === undefined ? null : [Math.abs(j1 - j2), j1 + j2],
    M: J === undefined ? null : [-J, J],
  }),
  warning: ([tj1, , tj2, , tJ]) =>
    Math.max(tj1, tj2, tJ) > 2 * WIGXJ_MAX_J
      ? `Above j = ${WIGXJ_MAX_J} the lab uses the slower BigInt factorial method, which can take 10 seconds or more.`
      : null,
  toCg: (t) => t,
  fromCg: (t) => t,
};

export const initCalculator = (initial) => initCoefficientForm(CONFIG, initial);
