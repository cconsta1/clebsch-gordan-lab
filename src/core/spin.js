// Spin parsing and selection rules. Ported from reference/cg.js, section 2.
// All angular momenta are stored DOUBLED as integers: j = 3/2 -> tj = 3.

// "3/2" -> 3, "2" -> 4, "-1/2" -> -1, "1.5" -> 3
export const parseSpin = (input) => {
  const s = String(input).trim();
  let t;
  if (s.includes("/")) {
    const [a, b] = s.split("/").map(Number);
    if (b === 2) t = a;
    else if (b === 1) t = 2 * a;
    else throw new Error(`"${s}": only integers and halves are allowed`);
  } else {
    t = 2 * Number(s);
  }
  if (!Number.isInteger(t)) throw new Error(`"${s}" is not an integer or half-integer`);
  return t;
};

export const spinToString = (t) => (t % 2 === 0 ? String(t / 2) : `${t}/2`);

// m is valid for j when |m| <= j and j - m is an integer
const isValidProjection = (tj, tm) => Math.abs(tm) <= tj && (tj - tm) % 2 === 0;

// |j1 - j2| <= J <= j1 + j2 and j1 + j2 + J integer
const satisfiesTriangle = (tj1, tj2, tJ) =>
  tJ >= Math.abs(tj1 - tj2) && tJ <= tj1 + tj2 && (tj1 + tj2 + tJ) % 2 === 0;

// Returns null if allowed, otherwise the reason the coefficient vanishes.
export const selectionRule = (tj1, tm1, tj2, tm2, tJ, tM) => {
  const all = [tj1, tm1, tj2, tm2, tJ, tM];
  if (!all.every(Number.isInteger)) return "non-integer doubled value";
  if (tj1 < 0 || tj2 < 0 || tJ < 0) return "negative angular momentum";
  if (!isValidProjection(tj1, tm1)) return "invalid m1 for j1";
  if (!isValidProjection(tj2, tm2)) return "invalid m2 for j2";
  if (!isValidProjection(tJ, tM)) return "invalid M for J";
  if (tm1 + tm2 !== tM) return "m1 + m2 != M";
  if (!satisfiesTriangle(tj1, tj2, tJ)) return "triangle rule violated";
  return null;
};

// All allowed (tm1, tm2) pairs for fixed tj1, tj2, tM, with tm1 ascending
export const mPairs = (tj1, tj2, tM) => {
  const out = [];
  for (let tm1 = -tj1; tm1 <= tj1; tm1 += 2) {
    const tm2 = tM - tm1;
    if (Math.abs(tm2) <= tj2) out.push([tm1, tm2]);
  }
  return out;
};
