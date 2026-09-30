// Feature 1: single coefficient calculator.

import { $, debounce, setFieldMessage, copyWithFeedback, radioValue, setRadio } from "./dom.js";
import { renderTex } from "./tex.js";
import { createStatus } from "./status.js";
import { saveSection } from "./urlSync.js";
import { createWorkerClient, isCancelled } from "../worker/client.js";
import { parseFields, parseIntegerField } from "../core/parse.js";
import { braketLatex } from "../core/format.js";
import { sci } from "../core/logScale.js";
import { SINGLE_WARN_J, SINGLE_MAX_J, DIGITS_MIN, DIGITS_MAX } from "../core/limits.js";

const FIELDS = ["j1", "m1", "j2", "m2", "J", "M"];
const J_SPEC = { nonNegative: true, maxJ: SINGLE_MAX_J };
const M_SPEC = { maxJ: SINGLE_MAX_J };
const SPECS = { j1: J_SPEC, m1: M_SPEC, j2: J_SPEC, m2: M_SPEC, J: J_SPEC, M: M_SPEC };
const GENERIC_BRAKET = "\\langle j_1\\;m_1,\\;j_2\\;m_2 \\,|\\, J\\;M \\rangle";

const getView = () => ({
  form: $("#calc-form"),
  braket: $("#calc-braket"),
  output: $("#calc-output"),
  exact: $("#calc-exact"),
  huge: $("#calc-huge"),
  p: $("#calc-p"),
  q: $("#calc-q"),
  decimalLabel: $("#calc-decimal-label"),
  decimal: $("#calc-decimal"),
  float: $("#calc-float"),
  zero: $("#calc-zero"),
  zeroTitle: $("#calc-zero-title"),
  zeroDetail: $("#calc-zero-detail"),
  copyLatex: $("#calc-copy-latex"),
  copyDecimal: $("#calc-copy-decimal"),
  meta: $("#calc-meta"),
  status: createStatus($("#calc-status")),
});

// ---------------------------------------------------------------------------
// Form
// ---------------------------------------------------------------------------

const readForm = (form) => ({
  ...Object.fromEntries(FIELDS.map((name) => [name, form.elements[name].value])),
  digits: form.elements.digits.value,
  tex: radioValue(form, "tex") ?? "frac",
});

const fillForm = (form, values) => {
  for (const name of [...FIELDS, "digits"]) form.elements[name].value = values[name];
  setRadio(form, "tex", values.tex);
};

const showFieldErrors = (form, errors, digitsResult) => {
  for (const name of FIELDS) setFieldMessage(form.elements[name], errors[name], errors[name] ? "error" : "");
  const digitsError = digitsResult.ok ? "" : digitsResult.error;
  setFieldMessage(form.elements.digits, digitsError, digitsError ? "error" : "");
};

// Amber outline on the fields that make the coefficient vanish
const markZeroFields = (form, fields) => {
  for (const name of fields) setFieldMessage(form.elements[name], "", "warn");
};

const largestJ = ([tj1, , tj2, , tJ]) => Math.max(tj1, tj2, tJ) / 2;

// ---------------------------------------------------------------------------
// Result rendering
// ---------------------------------------------------------------------------

const formatMs = (ms) => (ms < 1 ? "< 1 ms" : ms < 1000 ? `${ms.toFixed(0)} ms` : `${(ms / 1000).toFixed(2)} s`);

const digitCount = (n) => n.toString().length;

const renderExact = (view, result) => {
  view.huge.hidden = !result.huge;
  if (!result.huge) return renderTex(view.exact, result.latex.frac, true);
  const sign = result.r.sign < 0 ? "-" : "";
  renderTex(view.exact, `${sign}\\sqrt{p/q}`, true);
  view.huge.querySelector("summary").textContent =
    `p has ${digitCount(result.r.p)} digits, q has ${digitCount(result.r.q)} digits (show)`;
  view.p.textContent = result.r.p.toString();
  view.q.textContent = result.r.q.toString();
};

const floatLine = ({ r, float, floatError }) => {
  if (r.sign === 0 && float === 0) return "Naive double precision: 0";
  if (!Number.isFinite(float)) return `Naive double precision: ${float} (the terms overflow the double range)`;
  return `Naive double precision: ${float}  (error ${sci(floatError)})`;
};

const renderNumbers = (view, result, digits) => {
  view.decimalLabel.textContent = `Decimal (${digits} digits, truncated, all correct)`;
  view.decimal.textContent = result.decimal;
  view.float.textContent = floatLine(result);
  view.meta.textContent = `exact: ${formatMs(result.ms)} · ${result.engine}`;
};

const renderZero = (view, zero) => {
  view.zero.hidden = !zero;
  if (!zero) return;
  view.zeroTitle.textContent = `Zero: ${zero.title}`;
  view.zeroDetail.textContent = zero.detail;
};

// Hold the previous result at reduced opacity while inputs are invalid or a job runs
const setStale = (view, stale) => {
  view.output.style.opacity = stale ? "0.4" : "1";
  view.copyLatex.disabled = stale;
  view.copyDecimal.disabled = stale;
};

const renderBraket = (view, t) => renderTex(view.braket, t ? braketLatex(t) : GENERIC_BRAKET, true);

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export const initCalculator = (initial) => {
  const view = getView();
  const client = createWorkerClient();
  let latest = null; // last successful result
  let requestId = 0; // ignores answers to superseded requests
  let started = false;

  const stopPending = () => {
    requestId++;
    client.cancel();
  };

  const showResult = (result, digits) => {
    latest = result;
    view.status.clear();
    setStale(view, false);
    renderExact(view, result);
    renderNumbers(view, result, digits);
    renderZero(view, result.zero);
    if (result.zero) markZeroFields(view.form, result.zero.fields);
  };

  const showFailure = (err) => {
    if (isCancelled(err)) view.status.info("Computation cancelled. Press Enter to run it again.");
    else view.status.error(`Computation failed: ${err.message}`);
  };

  const compute = (t, digits) => {
    const id = ++requestId;
    setStale(view, true);
    view.status.busy("Computing exactly…", () => client.cancel());
    client.run("coefficient", { t, digits })
      .then((result) => id === requestId && showResult(result, digits))
      .catch((err) => id === requestId && showFailure(err));
  };

  const askToCompute = (t) => {
    stopPending();
    setStale(view, true);
    view.status.warn(
      `Large j (up to ${largestJ(t)}): the exact result has thousands of digits and may take a few seconds.`,
      { label: "Compute", onClick: () => update({ force: true }) });
  };

  const showInvalid = () => {
    stopPending();
    renderBraket(view, null);
    setStale(view, true);
    view.status.clear();
  };

  const update = ({ force = false } = {}) => {
    started = true;
    const raw = readForm(view.form);
    saveSection("calc", raw);
    const parsed = parseFields(raw, SPECS);
    const digits = parseIntegerField(raw.digits, DIGITS_MIN, DIGITS_MAX);
    showFieldErrors(view.form, parsed.errors, digits);
    if (!parsed.ok || !digits.ok) return showInvalid();
    const t = FIELDS.map((name) => parsed.values[name]);
    renderBraket(view, t);
    if (largestJ(t) > SINGLE_WARN_J && !force) return askToCompute(t);
    compute(t, digits.value);
  };

  const loadExample = (text) => {
    text.split(",").forEach((value, i) => (view.form.elements[FIELDS[i]].value = value));
    update({ force: true });
  };

  const debouncedUpdate = debounce(update, 150);

  view.form.addEventListener("input", (event) => {
    if (event.target.name === "tex") saveSection("calc", { tex: event.target.value });
    else debouncedUpdate();
  });
  view.form.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.target.tagName !== "INPUT") return;
    event.preventDefault();
    update({ force: true });
  });
  view.form.addEventListener("submit", (event) => event.preventDefault());
  for (const chip of view.form.querySelectorAll("[data-example]"))
    chip.addEventListener("click", () => loadExample(chip.dataset.example));
  view.copyLatex.addEventListener("click", () =>
    latest && copyWithFeedback(view.copyLatex, latest.latex[radioValue(view.form, "tex") ?? "frac"]));
  view.copyDecimal.addEventListener("click", () => latest && copyWithFeedback(view.copyDecimal, latest.decimal));

  fillForm(view.form, initial);
  setStale(view, true);

  return {
    onShow: () => started || update(),
    cancel: () => client.cancel(),
  };
};
