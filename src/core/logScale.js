// Pure helpers for the log-scale error chart. No DOM.

// Linear map from [d0, d1] to [r0, r1]
export const linearMap = ([d0, d1], [r0, r1]) => (x) =>
  d1 === d0 ? (r0 + r1) / 2 : r0 + ((x - d0) / (d1 - d0)) * (r1 - r0);

// Map a positive value through log10 onto [r0, r1]. domain is in decades.
export const logMap = (decades, range) => {
  const map = linearMap(decades, range);
  return (value) => map(Math.log10(value));
};

const isPlottable = (v) => Number.isFinite(v) && v > 0;

// Whole-decade bounds [lo, hi] around the positive finite values, with a floor
export const decadeBounds = (values, { minLo = -Infinity, minSpan = 2 } = {}) => {
  const logs = values.filter(isPlottable).map(Math.log10);
  if (logs.length === 0) return [minLo === -Infinity ? 0 : minLo, minSpan];
  const lo = Math.max(Math.floor(Math.min(...logs)), minLo);
  const hi = Math.max(Math.ceil(Math.max(...logs)), lo + minSpan);
  return [lo + 0, hi + 0]; // + 0 turns -0 into 0
};

const NICE_STEPS = [1, 2, 5, 10, 20, 25, 50, 100];

// Decade exponents to label, at most maxTicks of them, on a nice step
export const decadeTicks = (lo, hi, maxTicks = 8) => {
  const step = NICE_STEPS.find((s) => (hi - lo) / s <= maxTicks) ?? Math.ceil((hi - lo) / maxTicks);
  const first = Math.ceil(lo / step) * step;
  const ticks = [];
  for (let e = first; e <= hi; e += step) ticks.push(e);
  return ticks;
};

// 1, 2, 5, 10, 20, 50, ... inside [min, max], for a log x axis of j values
export const oneTwoFiveTicks = (min, max) => {
  const ticks = [];
  for (let e = Math.floor(Math.log10(min)); 10 ** e <= max; e++)
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** e;
      if (v >= min && v <= max) ticks.push(v);
    }
  return ticks;
};

const SUPERSCRIPT = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };

// 10^-16 -> "10⁻¹⁶", 10^0 -> "1"
export const powerLabel = (exponent) =>
  exponent === 0 ? "1" : "10" + [...String(exponent)].map((c) => SUPERSCRIPT[c]).join("");

// How a point is drawn: on the scale, pinned at the bottom (exact match), or pinned at the top
export const pointKind = (value) => {
  if (value === 0) return "zero";
  if (!Number.isFinite(value)) return "overflow";
  return "value";
};

// Short scientific form for tooltips and tables: 3.64e-1
export const sci = (value, digits = 2) =>
  Number.isFinite(value) ? value.toExponential(digits) : String(value);
