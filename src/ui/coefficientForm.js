// The form and result shared by the two calculators (Clebsch-Gordan and 3j).
// Each calculator supplies a config: its fields, its LaTeX, its job, and how it
// maps to the other notation. Element ids are `${config.id}-...`.
//
// A result is only ever shown next to the equation it belongs to. When the inputs
// change to something without a value yet, the numbers are hidden, not dimmed.

import { $, h, debounce, setFieldState, setFieldMessage, showGroupErrors, copyWithFeedback, radioValue, setRadio } from "./dom.js";
import { renderTex } from "./tex.js";
import { createStatus } from "./status.js";
import { saveSection, checkpoint } from "./urlSync.js";
import { createWorkerClient, isCancelled } from "../worker/client.js";
import { parseFields, parseIntegerField, parseSpinField } from "../core/parse.js";
import { spinText } from "../core/format.js";
import { spinToString } from "../core/spin.js";
import { describeFloat } from "../core/floatCheck.js";
import { racahSteps, racahLatex, passedRules } from "../core/racahSteps.js";
import { DIGITS_MIN, DIGITS_MAX } from "../core/limits.js";

const INPUT_DELAY_MS = 150;
const INCOMPLETE_DELAY_MS = 700; // let "3/" become "3/2" before calling it an error
const INLINE_DIGITS = 12; // longer integers are shown by name and listed below
const COMPACT_LENGTH = 24; // LaTeX with longer numbers gets a smaller size

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const formatMs = (ms) => (ms < 1 ? "under 1 ms" : ms < 1000 ? `${ms.toFixed(0)} ms` : `${(ms / 1000).toFixed(1)} s`);

const digitCount = (x) => (x < 0n ? -x : x).toString().length;

// A long integer by its name, a short one as itself
export const nameIfLong = (x, name) => (digitCount(x) > INLINE_DIGITS ? name : (x < 0n ? -x : x).toString());

const RANGE_LENGTH = 9; // what fits beside a field label

// "−3/2…3/2", or "±999/2" when that would not fit
const rangeText = ([min, max]) => {
  const text = `${spinText(min)}…${spinText(max)}`;
  return text.length > RANGE_LENGTH && min === -max ? `±${spinText(max)}` : text;
};

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const getView = (id) => {
  const el = (name) => $(`#${id}-${name}`);
  return {
    el,
    form: el("form"),
    message: el("msg"),
    equation: el("equation"),
    output: el("output"),
    live: el("live"),
    status: createStatus(el("status")),
  };
};

const renderEquation = (view, lhs, rhs) => {
  view.equation.dataset.compact = String((rhs.match(/\d+/g) ?? []).join("").length > COMPACT_LENGTH);
  renderTex(view.equation, `\\displaystyle ${lhs} = ${rhs}`);
};

// p, q (or n, s, q) in full, for values too long for the equation
const renderLongParts = (view, result, parts) => {
  const box = view.el("huge");
  const long = result.huge ? Object.entries(parts).filter(([, value]) => digitCount(value) > INLINE_DIGITS) : [];
  box.hidden = long.length === 0;
  if (box.hidden) return;
  box.querySelector("summary").textContent = long.map(([name, value]) => `${name} has ${plural(digitCount(value), "digit")}`).join(", ");
  box.querySelector("div").replaceChildren(...long.map(([name, value]) =>
    h("p", {}, [h("var", {}, [name]), ` = ${value}`])));
};

const renderDecimal = (view, { text, firstPlace }, digits) => {
  view.el("decimal").textContent = text;
  view.el("decimal-note").textContent = firstPlace === null
    ? `${plural(digits, "decimal place")}, truncated. Every digit shown is correct.`
    : `Not zero: the first nonzero digit is at decimal place ${firstPlace}. ` +
      `${plural(digits, "significant digit")}, truncated.`;
};

const renderFloat = (view, { float, floatCheck }) => {
  const { failed, text } = describeFloat(float, floatCheck);
  view.el("float").textContent = String(float);
  view.el("float-note").textContent = text;
  view.el("float").parentElement.dataset.failed = String(failed);
};

const renderZero = (view, zero) => {
  const box = view.el("zero");
  box.hidden = !zero;
  if (!zero) return;
  view.el("zero-reasons").replaceChildren(...zero.reasons.map(({ title, detail }) =>
    h("li", {}, [h("strong", {}, [title]), h("span", {}, [detail])])));
};

const renderWhy = (view, result, config) => {
  const box = view.el("why");
  box.hidden = Boolean(result.zero);
  if (box.hidden) return;
  const t = config.toCg(result.t), options = { symbol3j: config.symbol3j };
  view.el("why-rules").replaceChildren(...passedRules(t, options).map(({ name, detail }) =>
    h("li", {}, [h("strong", {}, [name]), h("span", {}, [detail])])));
  const steps = racahSteps(t, options);
  const tex = racahLatex(steps);
  view.el("why-sum").textContent = tex
    ? `The Racah sum S has ${plural(steps.count, "term")}. A collects the factorials under the root.`
    : `The Racah sum has ${plural(steps.count, "term")} (k = ${steps.kmin} to ${steps.kmax}), too long to write out here.`;
  const formula = view.el("why-formula");
  formula.hidden = !tex;
  if (tex) renderTex(formula, `\\displaystyle ${tex.S},\\quad ${tex.A},\\quad ${config.resultTex(t)}`);
};

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export const initCoefficientForm = (config, initial) => {
  const { fields, section, specs, names } = config;
  const view = getView(config.id);
  const client = createWorkerClient();
  const inputs = Object.fromEntries(fields.map((name) => [name, view.form.elements[name]]));
  let latest = null; // last result, with the digits it was computed for
  let requestId = 0; // ignores answers to superseded requests
  let started = false;

  const texStyle = () => radioValue(view.form, "tex") ?? config.defaultTex;

  const readForm = () => ({
    ...Object.fromEntries(fields.map((name) => [name, inputs[name].value])),
    digits: view.form.elements.digits.value,
    tex: texStyle(),
  });

  const fill = (values) => {
    for (const name of fields) if (values[name] !== undefined) inputs[name].value = values[name];
    if (values.digits !== undefined) view.form.elements.digits.value = values.digits;
    if (values.tex !== undefined) setRadio(view.form, "tex", values.tex);
    config.onFill?.(values);
  };

  const stopPending = () => {
    requestId++;
    client.cancel();
  };

  const setReady = (ready) => {
    view.output.dataset.empty = String(!ready);
    for (const button of view.output.querySelectorAll("button")) button.disabled = !ready;
  };

  // The equation without a value: inputs are invalid, or the value is not there yet
  const showEmpty = (t) => {
    renderEquation(view, t ? config.lhs(t) : config.genericLhs, "\\;?");
    setReady(false);
  };

  // What is legal next to each m, and for the total J
  const renderRanges = (values) => {
    const ranges = config.ranges(values);
    for (const [name, range] of Object.entries(ranges))
      view.el(`${name}-range`).textContent = range ? rangeText(range) : "";
  };

  const valueTex = (result) => (result.huge ? config.longTex(result.r) : result.latex[texStyle()]);

  const renderResult = () => {
    const { result, digits } = latest;
    renderEquation(view, config.lhs(result.t), valueTex(result));
    renderLongParts(view, result, config.parts(result.r));
    renderZero(view, result.zero);
    renderDecimal(view, result.decimal, digits);
    renderFloat(view, result);
    renderWhy(view, result, config);
    config.renderExtra?.(result);
    view.el("meta").textContent = `Computed in ${formatMs(result.ms)} by ${result.engine}.`;
    setReady(true);
  };

  const announce = ({ zero, text, decimal }) => {
    view.live.textContent = zero
      ? `Zero. ${zero.reasons.map((r) => `${r.title}.`).join(" ")}`
      : `Exact value ${text}. Decimal ${decimal.text.slice(0, 10)}${decimal.firstPlace === null ? "" : ` times ten to the minus ${decimal.firstPlace}`}.`;
  };

  const showResult = (result, digits) => {
    latest = { result, digits };
    view.status.clear();
    renderResult();
    for (const { fields: responsible } of result.zero?.reasons ?? [])
      for (const name of responsible) setFieldState(inputs[name], "warn");
    announce(result);
  };

  const runAgain = { label: "Compute", onClick: () => update({ force: true }) };

  const showFailure = (err, t) => {
    showEmpty(t);
    if (isCancelled(err)) view.status.info("Computation cancelled.", runAgain);
    else view.status.error(`Computation failed: ${err.message}`, runAgain);
  };

  const compute = (t, digits) => {
    const id = ++requestId;
    view.status.busy("Computing", () => client.cancel(), () => showEmpty(t));
    client.run(config.job, { t, digits })
      .then((result) => id === requestId && showResult(result, digits))
      .catch((err) => id === requestId && showFailure(err, t));
  };

  const showInvalid = () => {
    stopPending();
    showEmpty(null);
    view.status.clear();
    view.live.textContent = "";
  };

  const isLatest = (t) => latest?.result.t.every((value, i) => value === t[i]) ?? false;

  const update = ({ force = false, settled = force } = {}) => {
    delayedUpdate.cancel();
    settledUpdate.cancel();
    started = true;
    const raw = readForm();
    saveSection(section, raw);
    const parsed = parseFields(raw, specs);
    if (parsed.incomplete && !settled) return settledUpdate();
    const digits = parseIntegerField(raw.digits, DIGITS_MIN, DIGITS_MAX);
    showGroupErrors(view.message, view.form, parsed.errors, names);
    setFieldMessage(view.form.elements.digits, digits.ok ? "" : digits.error, digits.ok ? "" : "error");
    renderRanges(parsed.values);
    if (!parsed.ok || !digits.ok) return showInvalid();
    const t = fields.map((name) => parsed.values[name]);
    const warning = force || isLatest(t) ? null : config.warning?.(t);
    if (!warning) return compute(t, digits.value);
    stopPending();
    showEmpty(t);
    view.status.warn(warning, runAgain);
  };

  const delayedUpdate = debounce(() => update(), INPUT_DELAY_MS);
  const settledUpdate = debounce(() => update({ settled: true }), INCOMPLETE_DELAY_MS);

  const loadExample = (text) => {
    const values = text.split(",");
    if (fields.some((name, i) => inputs[name].value !== values[i])) checkpoint();
    fill(Object.fromEntries(fields.map((name, i) => [name, values[i]])));
    update({ force: true });
  };

  // Arrow keys step by 1 (which keeps j - m an integer), with Shift by 1/2
  const step = (input, direction, half) => {
    const parsed = parseSpinField(input.value);
    if (!parsed.ok) return;
    const { nonNegative, maxJ } = specs[input.name];
    const next = parsed.t + direction * (half ? 1 : 2);
    if (Math.abs(next) > 2 * maxJ || (nonNegative && next < 0)) return;
    input.value = spinToString(next);
    delayedUpdate();
  };

  view.form.addEventListener("input", ({ target }) => {
    if (target.name === "tex") {
      saveSection(section, { tex: target.value });
      if (latest && view.output.dataset.empty === "false") renderResult();
    } else if (target.name === "digits" || target.name in inputs) delayedUpdate();
  });
  view.form.addEventListener("keydown", (event) => {
    const { target, key } = event;
    if (target.tagName !== "INPUT" || target.type !== "text") return;
    if (key === "Enter") {
      event.preventDefault();
      update({ force: true });
    } else if ((key === "ArrowUp" || key === "ArrowDown") && target.name in inputs) {
      event.preventDefault();
      step(target, key === "ArrowUp" ? 1 : -1, event.shiftKey);
    }
  });
  view.form.addEventListener("submit", (event) => event.preventDefault());
  for (const button of view.form.querySelectorAll("[data-example]"))
    button.addEventListener("click", () => loadExample(button.dataset.example));

  const copyOn = (name, text) => {
    const button = view.el(name);
    button.addEventListener("click", () => latest && copyWithFeedback(button, text(latest.result)));
  };
  copyOn("copy-equation", (result) => `${config.lhs(result.t)} = ${result.latex[texStyle()]}`);
  copyOn("copy-latex", (result) => result.latex[texStyle()]);
  copyOn("copy-decimal", (result) => result.decimal.text);
  config.bindExtra?.({ copyOn, latest: () => latest?.result ?? null });

  fill(initial);
  showEmpty(null);

  return {
    onShow: () => started || update({ settled: true }),
    cancel: () => client.cancel(),
    // Quantum numbers as Clebsch-Gordan arguments, or null while they are invalid
    toCg: () => {
      const parsed = parseFields(readForm(), specs);
      return parsed.ok ? config.toCg(fields.map((name) => parsed.values[name])) : null;
    },
    digits: () => view.form.elements.digits.value,
    // Take over quantum numbers from the other calculator
    fromCg: (t, digits) => {
      fill({ ...Object.fromEntries(config.fromCg(t).map((value, i) => [fields[i], spinToString(value)])), digits });
      started = false;
    },
    // Back or Forward: new contents, recomputed when next shown
    restore: (values) => {
      stopPending();
      fill(values);
      started = false;
    },
  };
};
