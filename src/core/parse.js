// Strict input validation for the UI. The conversion itself is done by
// parseSpin (unchanged from the reference); this layer rejects the inputs
// parseSpin would silently accept, like "" or "1e1".

import { parseSpin } from "./spin.js";

// Integer, n/2, n/1, or a decimal ending in .0 or .5, with optional sign
const SPIN_PATTERN = /^[+-]?\d+(\/[12]|\.[05])?$/;

const FORMAT_HINT = "Use an integer or half-integer, e.g. 2, 3/2, -1/2";

const fail = (error) => ({ ok: false, error });

// Parse one field. Options: nonNegative (for j values), maxJ (hard cap on |value|)
export const parseSpinField = (text, { nonNegative = false, maxJ = Infinity } = {}) => {
  const s = String(text ?? "").trim();
  if (s === "") return fail("Required");
  if (!SPIN_PATTERN.test(s)) return fail(FORMAT_HINT);
  const t = parseSpin(s);
  if (nonNegative && t < 0) return fail("Must be ≥ 0");
  if (Math.abs(t) > 2 * maxJ) return fail(`Too large (limit ${maxJ})`);
  return { ok: true, t };
};

// Parse several fields at once. specs: { name: options }, raw: { name: text }
// Returns { ok, values: { name: t }, errors: { name: message } }
export const parseFields = (raw, specs) => {
  const values = {}, errors = {};
  for (const [name, options] of Object.entries(specs)) {
    const result = parseSpinField(raw[name], options);
    if (result.ok) values[name] = result.t;
    else errors[name] = result.error;
  }
  return { ok: Object.keys(errors).length === 0, values, errors };
};

// Integer in [min, max], used for the digits field
export const parseIntegerField = (text, min, max) => {
  const s = String(text ?? "").trim();
  if (!/^\d+$/.test(s)) return fail(`Whole number from ${min} to ${max}`);
  const n = Number(s);
  if (n < min || n > max) return fail(`Whole number from ${min} to ${max}`);
  return { ok: true, value: n };
};

// "600, 800 1000" -> [600, 800, 1000]; integers in [1, maxJ]
export const parseIntegerList = (text, maxJ) => {
  const parts = String(text ?? "").split(/[\s,;]+/).filter(Boolean);
  const bad = parts.find((p) => !/^\d+$/.test(p) || Number(p) < 1 || Number(p) > maxJ);
  if (bad !== undefined) return fail(`"${bad}" is not a whole number from 1 to ${maxJ}`);
  return { ok: true, values: parts.map(Number) };
};
