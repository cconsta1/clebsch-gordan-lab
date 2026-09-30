// App state <-> query string. Pure: takes and returns strings, never touches window.
// Keys are namespaced per section: ?tab=table&t.j1=3/2&t.j2=1
// Only values that differ from the defaults are written, so URLs stay short.

export const TABS = ["calculator", "table", "precision", "coupling", "theory"];

export const DEFAULT_STATE = Object.freeze({
  tab: "calculator",
  calc: { mode: "cg", j1: "3/2", m1: "1/2", j2: "1", m2: "0", J: "5/2", M: "1/2", digits: "20", tex: "frac" },
  w3j: { j1: "3/2", j2: "3/2", j3: "1", m1: "3/2", m2: "-1/2", m3: "-1", digits: "20", tex: "nsq", cg: "0" },
  table: { j1: "1", j2: "1/2", view: "m" },
  precision: { extra: "" },
  coupling: { j: "7/2", l: "1" },
});

const PREFIX = { calc: "c", w3j: "w", table: "t", precision: "p", coupling: "cp" };

// Fields that only accept a fixed set of values
const CHOICES = {
  "calc.mode": ["cg", "3j"],
  "calc.tex": ["frac", "inline"],
  "w3j.tex": ["nsq", "pq"],
  "w3j.cg": ["0", "1"],
  "table.view": ["m", "j"],
};

const MAX_VALUE_LENGTH = 64;

const SECTIONS = Object.keys(PREFIX);

const isAllowed = (section, key, value) => {
  const choices = CHOICES[`${section}.${key}`];
  return value.length <= MAX_VALUE_LENGTH && (!choices || choices.includes(value));
};

const decodeSection = (params, section) => {
  const out = { ...DEFAULT_STATE[section] };
  for (const key of Object.keys(out)) {
    const value = params.get(`${PREFIX[section]}.${key}`);
    if (value !== null && isAllowed(section, key, value)) out[key] = value;
  }
  return out;
};

export const decodeState = (search) => {
  const params = new URLSearchParams(search);
  const tab = params.get("tab");
  const state = { tab: TABS.includes(tab) ? tab : DEFAULT_STATE.tab };
  for (const section of SECTIONS) state[section] = decodeSection(params, section);
  return state;
};

// encodeURIComponent, but keep "/" readable ("3/2" instead of "3%2F2")
const encodeValue = (value) => encodeURIComponent(value).replace(/%2F/gi, "/");

const changedPairs = (state, section) =>
  Object.entries(state[section] ?? {})
    .filter(([key, value]) => value !== DEFAULT_STATE[section][key])
    .map(([key, value]) => `${PREFIX[section]}.${key}=${encodeValue(value)}`);

// Returns "" or "?..." ready for history.replaceState
export const encodeState = (state) => {
  const pairs = state.tab !== DEFAULT_STATE.tab ? [`tab=${state.tab}`] : [];
  for (const section of SECTIONS) pairs.push(...changedPairs(state, section));
  return pairs.length ? `?${pairs.join("&")}` : "";
};

// Immutable update of one section
export const updateSection = (state, section, patch) => ({
  ...state,
  [section]: { ...state[section], ...patch },
});
