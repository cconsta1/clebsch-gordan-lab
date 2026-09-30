// Human-readable reasons why a coefficient is zero, and which input
// fields are responsible. t = [tj1, tm1, tj2, tm2, tJ, tM] (doubled values).

import { selectionRule } from "./spin.js";
import { spinText } from "./format.js";

const projectionDetail = (mName, jName, tj, tm) =>
  `${mName} = ${spinText(tm)} is not one of −${jName}, −${jName}+1, …, ${jName} (${jName} = ${spinText(tj)}).`;

const triangleDetail = (tj1, tj2, tJ) =>
  `Need |j₁ − j₂| ≤ J ≤ j₁ + j₂ with j₁ + j₂ + J an integer. ` +
  `Here |j₁ − j₂| = ${spinText(Math.abs(tj1 - tj2))}, j₁ + j₂ = ${spinText(tj1 + tj2)}, J = ${spinText(tJ)}.`;

// One entry per reason string returned by selectionRule
const RULES = {
  "non-integer doubled value": () => ({
    title: "Invalid input", detail: "All values must be integers or half-integers.", fields: [],
  }),
  "negative angular momentum": () => ({
    title: "Negative angular momentum", detail: "j₁, j₂ and J must be ≥ 0.", fields: ["j1", "j2", "J"],
  }),
  "invalid m1 for j1": ([tj1, tm1]) => ({
    title: "m₁ out of range", detail: projectionDetail("m₁", "j₁", tj1, tm1), fields: ["m1"],
  }),
  "invalid m2 for j2": ([, , tj2, tm2]) => ({
    title: "m₂ out of range", detail: projectionDetail("m₂", "j₂", tj2, tm2), fields: ["m2"],
  }),
  "invalid M for J": ([, , , , tJ, tM]) => ({
    title: "M out of range", detail: projectionDetail("M", "J", tJ, tM), fields: ["M"],
  }),
  "m1 + m2 != M": ([, tm1, , tm2, , tM]) => ({
    title: "m₁ + m₂ ≠ M",
    detail: `Projections must add up: m₁ + m₂ = ${spinText(tm1 + tm2)} but M = ${spinText(tM)}.`,
    fields: ["m1", "m2", "M"],
  }),
  "triangle rule violated": ([tj1, , tj2, , tJ]) => ({
    title: "Triangle rule violated", detail: triangleDetail(tj1, tj2, tJ), fields: ["j1", "j2", "J"],
  }),
};

// <j1 0 j2 0 | J 0> vanishes when j1 + j2 + J is odd
const isParityZero = ([tj1, tm1, tj2, tm2, tJ]) =>
  tm1 === 0 && tm2 === 0 && ((tj1 + tj2 + tJ) / 2) % 2 === 1;

const accidentalZero = (t) =>
  isParityZero(t)
    ? {
        title: "Parity rule (all projections zero)",
        detail: "Selection rules are satisfied, but ⟨j₁ 0 j₂ 0 | J 0⟩ = 0 whenever j₁ + j₂ + J is odd: the Racah sum cancels exactly.",
        fields: [],
      }
    : {
        title: "Accidental zero",
        detail: "Selection rules are satisfied, but the terms of the Racah sum cancel exactly.",
        fields: [],
      };

// Returns null when the coefficient is nonzero, otherwise { rule, title, detail, fields }
export const explainZero = (t, result) => {
  const rule = selectionRule(...t);
  if (rule !== null) return { rule, ...RULES[rule](t) };
  if (result.sign !== 0) return null;
  return { rule: "accidental", ...accidentalZero(t) };
};
