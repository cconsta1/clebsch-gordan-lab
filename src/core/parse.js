// Strict input validation for the UI. The conversion itself is done by
// parseSpin (unchanged from the reference); this layer normalises the ways
// people write halves (−1/2, ½, .5) and rejects the inputs parseSpin would
// silently accept, like "" or "1e1".

import { parseSpin } from "./spin.js";

// Integer, n/2, n/1, or a decimal ending in .0 or .5, with optional sign
const SPIN_PATTERN = /^[+-]?\d+(\/[12]|\.[05])?$/;

// Could still become a valid value with the next keystroke
const INCOMPLETE_PATTERN = /^[+-]?(\d+[/.]|\.)?$/;

const NUMBER_PATTERN = /^([+-]?\d+)(?:\/(\d+)|(\.\d+))?$/;

const fail = (error, extra = {}) => ({ ok: false, error, ...extra });

// "−1/2" -> "-1/2", "1½" -> "3/2", "3 / 2" -> "3/2", ".5" -> "0.5", "1.50" -> "1.5"
export const normaliseSpin = (text) =>
  String(text ?? "")
    .trim()
    .replace(/[\u2212\u2012\u2013]/g, "-")
    .replace(/^([+-]?)(\d*)½$/, (_, sign, whole) => `${sign}${2 * Number(whole) + 1}/2`)
    .replace(/\s*\/\s*/g, "/")
    .replace(/^([+-])\s+/, "$1")
    .replace(/^([+-]?)\.(?=\d)/, "$10.")
    .replace(/(\.\d)0+$/, "$1");

const halfText = (n) => (n % 2 === 0 ? String(n / 2) : `${n}/2`);

// Why a finished input is not a spin, and what to write instead
const formatError = (s) => {
  const match = NUMBER_PATTERN.exec(s);
  if (!match || match[2] === "0") return `"${s}" is not a number. Write 2, 3/2 or 1.5.`;
  const value = match[2] ? Number(match[1]) / Number(match[2]) : Number(s);
  const low = Math.floor(2 * value), high = Math.ceil(2 * value);
  if (low === high) return `Write ${s} as ${halfText(low)}.`;
  return `${s} is not an integer or half-integer. The nearest are ${halfText(low)} and ${halfText(high)}.`;
};

// Parse one field. Options: nonNegative (for j values), maxJ (hard cap on |value|)
export const parseSpinField = (text, { nonNegative = false, maxJ = Infinity } = {}) => {
  const s = normaliseSpin(text);
  if (INCOMPLETE_PATTERN.test(s)) return fail(s === "" ? "Enter a value." : `"${s}" is incomplete.`, { incomplete: true });
  if (!SPIN_PATTERN.test(s)) return fail(formatError(s));
  const t = parseSpin(s);
  if (nonNegative && t < 0) return fail("Must be ≥ 0.");
  if (Math.abs(t) > 2 * maxJ) return fail(`Too large: the limit is ${maxJ}.`);
  return { ok: true, t: t + 0 };
};

// Parse several fields at once. specs: { name: options }, raw: { name: text }
// Returns { ok, values: { name: t }, errors: { name: message }, incomplete }
// where incomplete means every error is an unfinished input.
export const parseFields = (raw, specs) => {
  const values = {}, errors = {};
  let incomplete = true;
  for (const [name, options] of Object.entries(specs)) {
    const result = parseSpinField(raw[name], options);
    if (result.ok) values[name] = result.t;
    else {
      errors[name] = result.error;
      incomplete &&= result.incomplete === true;
    }
  }
  const ok = Object.keys(errors).length === 0;
  return { ok, values, errors, incomplete: !ok && incomplete };
};

// Integer in [min, max], used for the decimal places field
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
