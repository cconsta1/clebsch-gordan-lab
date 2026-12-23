// Human-readable reasons why a coefficient is zero, and which input
// fields are responsible. t = [tj1, tm1, tj2, tm2, tJ, tM] (doubled values).

import { spinText } from "./format.js";

const isOdd = (t) => t % 2 !== 0;

// "0, 1, 2" or "−3/2, −1/2, …, 3/2"
const listFrom = (tMin, tMax) => {
  const count = (tMax - tMin) / 2 + 1;
  const at = (i) => spinText(tMin + 2 * i);
  if (count <= 4) return Array.from({ length: count }, (_, i) => at(i)).join(", ");
  return `${at(0)}, ${at(1)}, …, ${spinText(tMax)}`;
};

const negativeJ = ([tj1, , tj2, , tJ]) => {
  const fields = [["j1", tj1], ["j2", tj2], ["J", tJ]].filter(([, tj]) => tj < 0).map(([name]) => name);
  return fields.length === 0 ? null : {
    rule: "negative angular momentum", title: "Negative angular momentum", detail: "j₁, j₂ and J must be ≥ 0.", fields,
  };
};

const triangle = ([tj1, , tj2, , tJ]) => {
  const tMin = Math.abs(tj1 - tj2), tMax = tj1 + tj2;
  const allowed = `j₁ = ${spinText(tj1)} and j₂ = ${spinText(tj2)} couple to J = ${listFrom(tMin, tMax)}.`;
  const fields = ["j1", "j2", "J"], rule = "triangle rule violated";
  if (isOdd(tMax + tJ))
    return { rule, title: "J has the wrong step", detail: `j₁ + j₂ + J must be an integer. ${allowed}`, fields };
  if (tJ >= tMin && tJ <= tMax) return null;
  return {
    rule, title: "Triangle rule violated",
    detail: `Need |j₁ − j₂| ≤ J ≤ j₁ + j₂. Here |j₁ − j₂| = ${spinText(tMin)}, j₁ + j₂ = ${spinText(tMax)}, J = ${spinText(tJ)}.`,
    fields,
  };
};

const projection = (rule, mName, jName, field, tj, tm) => {
  const allowed = `${jName} = ${spinText(tj)} allows ${mName} = ${listFrom(-tj, tj)}.`;
  if (isOdd(tj - tm))
    return { rule, title: `${mName} has the wrong step`, detail: `${jName} − ${mName} must be an integer. ${allowed}`, fields: [field] };
  if (Math.abs(tm) <= tj) return null;
  return { rule, title: `${mName} out of range`, detail: `|${mName}| cannot exceed ${jName}. ${allowed}`, fields: [field] };
};

const projectionSum = ([, tm1, , tm2, , tM]) =>
  tm1 + tm2 === tM ? null : {
    rule: "m1 + m2 != M", title: "m₁ + m₂ ≠ M",
    detail: `Projections must add up: m₁ + m₂ = ${spinText(tm1 + tm2)} but M = ${spinText(tM)}.`,
    fields: ["m1", "m2", "M"],
  };

// Every broken selection rule: the j values first, because an impossible J is the
// root cause of whatever is then wrong with M.
export const brokenRules = (t) => {
  const [tj1, tm1, tj2, tm2, tJ, tM] = t;
  const negative = negativeJ(t);
  if (negative) return [negative];
  return [
    triangle(t),
    projection("invalid m1 for j1", "m₁", "j₁", "m1", tj1, tm1),
    projection("invalid m2 for j2", "m₂", "j₂", "m2", tj2, tm2),
    projection("invalid M for J", "M", "J", "M", tJ, tM),
    projectionSum(t),
  ].filter(Boolean);
};

// <j1 0 j2 0 | J 0> vanishes when j1 + j2 + J is odd
const isParityZero = ([tj1, tm1, tj2, tm2, tJ]) =>
  tm1 === 0 && tm2 === 0 && ((tj1 + tj2 + tJ) / 2) % 2 === 1;

const accidentalZero = (t) =>
  isParityZero(t)
    ? {
        title: "Parity rule (all projections zero)",
        detail: "Selection rules are satisfied, but ⟨j₁ 0 j₂ 0 | J 0⟩ = 0 whenever j₁ + j₂ + J is odd: the Racah sum cancels exactly.",
      }
    : {
        title: "Accidental zero",
        detail: "Selection rules are satisfied, but the terms of the Racah sum cancel exactly.",
      };

// Returns null when the coefficient is nonzero. Otherwise the first reason
// { rule, title, detail, fields }, plus reasons: the full list.
export const explainZero = (t, result) => {
  if (result.sign !== 0) return null;
  const broken = brokenRules(t);
  const reasons = broken.length > 0 ? broken : [{ rule: "accidental", ...accidentalZero(t), fields: [] }];
  return { ...reasons[0], reasons };
};
