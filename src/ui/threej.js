// Wigner 3j calculator (prime-factorisation engine), next to the CG calculator.

import { $, debounce, setFieldMessage, copyWithFeedback, radioValue, setRadio } from "./dom.js";
import { renderTex } from "./tex.js";
import { createStatus } from "./status.js";
import { saveSection } from "./urlSync.js";
import { createWorkerClient, isCancelled } from "../worker/client.js";
import { parseFields, parseIntegerField } from "../core/parse.js";
import { threeJSymbolLatex, braketLatex } from "../core/format.js";
import { WIGXJ_WARN_J, WIGXJ_MAX_J, DIGITS_MIN, DIGITS_MAX } from "../core/limits.js";

const FIELDS = ["j1", "j2", "j3", "m1", "m2", "m3"];
const J_SPEC = { nonNegative: true, maxJ: WIGXJ_MAX_J };
const M_SPEC = { maxJ: WIGXJ_MAX_J };
const SPECS = { j1: J_SPEC, j2: J_SPEC, j3: J_SPEC, m1: M_SPEC, m2: M_SPEC, m3: M_SPEC };
const GENERIC_SYMBOL = "\\begin{pmatrix} j_1 & j_2 & j_3 \\\\ m_1 & m_2 & m_3 \\end{pmatrix}";
const CG_RELATION = "\\langle j_1 m_1\\, j_2 m_2 | j_3, {-m_3}\\rangle = (-1)^{j_1-j_2-m_3}\\sqrt{2j_3+1}\\,"
  + "\\begin{pmatrix} j_1 & j_2 & j_3 \\\\ m_1 & m_2 & m_3 \\end{pmatrix}";

const getView = () => ({
  form: $("#w3j-form"),
  symbol: $("#w3j-symbol"),
  output: $("#w3j-output"),
  exact: $("#w3j-exact"),
  huge: $("#w3j-huge"),
  n: $("#w3j-n"),
  s: $("#w3j-s"),
  q: $("#w3j-q"),
  decimalLabel: $("#w3j-decimal-label"),
  decimal: $("#w3j-decimal"),
  double: $("#w3j-double"),
  zero: $("#w3j-zero"),
  zeroTitle: $("#w3j-zero-title"),
  zeroDetail: $("#w3j-zero-detail"),
  showCg: $("#w3j-show-cg"),
  cg: $("#w3j-cg"),
  cgRelation: $("#w3j-cg-relation"),
  cgValue: $("#w3j-cg-value"),
  cgDecimal: $("#w3j-cg-decimal"),
  copyLatex: $("#w3j-copy-latex"),
  copyDecimal: $("#w3j-copy-decimal"),
  meta: $("#w3j-meta"),
  status: createStatus($("#w3j-status")),
});

// ---------------------------------------------------------------------------
// Form
// ---------------------------------------------------------------------------

const readForm = (form) => ({
  ...Object.fromEntries(FIELDS.map((name) => [name, form.elements[name].value])),
  digits: form.elements.digits.value,
  tex: radioValue(form, "tex") ?? "nsq",
});

const fillForm = (view, values) => {
  for (const name of [...FIELDS, "digits"]) view.form.elements[name].value = values[name];
  setRadio(view.form, "tex", values.tex);
  view.showCg.checked = values.cg === "1";
};

const showFieldErrors = (form, errors, digitsResult) => {
  for (const name of FIELDS) setFieldMessage(form.elements[name], errors[name], errors[name] ? "error" : "");
  const digitsError = digitsResult.ok ? "" : digitsResult.error;
  setFieldMessage(form.elements.digits, digitsError, digitsError ? "error" : "");
};

const markZeroFields = (form, fields) => {
  for (const name of fields) setFieldMessage(form.elements[name], "", "warn");
};

const largestJ = (t) => Math.max(t[0], t[1], t[2]) / 2;

// ---------------------------------------------------------------------------
// Result rendering
// ---------------------------------------------------------------------------

const formatMs = (ms) => (ms < 1 ? "< 1 ms" : ms < 1000 ? `${ms.toFixed(0)} ms` : `${(ms / 1000).toFixed(2)} s`);

const digitCount = (x) => (x < 0n ? -x : x).toString().length;

const renderExact = (view, result) => {
  view.huge.hidden = !result.huge;
  if (!result.huge) return renderTex(view.exact, result.latex.nsq, true);
  renderTex(view.exact, `${result.r.n < 0n ? "-" : ""}\\frac{n}{q}\\sqrt{s}`, true);
  const { n, s, q } = result.r;
  view.huge.querySelector("summary").textContent =
    `n, s, q have ${digitCount(n)}, ${digitCount(s)}, ${digitCount(q)} digits (show)`;
  view.n.textContent = n.toString();
  view.s.textContent = s.toString();
  view.q.textContent = q.toString();
};

const renderNumbers = (view, result, digits) => {
  view.decimalLabel.textContent = `Decimal (${digits} digits, truncated, all correct)`;
  view.decimal.textContent = result.decimal;
  view.double.textContent = `Double from n√s/q (≤ 6 roundings): ${result.double}`;
  view.meta.textContent = `exact: ${formatMs(result.ms)}`;
};

const renderZero = (view, zero) => {
  view.zero.hidden = !zero;
  if (!zero) return;
  view.zeroTitle.textContent = `Zero: ${zero.title}`;
  view.zeroDetail.textContent = zero.detail;
};

const renderCg = (view, cg) => {
  view.cg.hidden = !view.showCg.checked;
  if (view.cg.hidden) return;
  renderTex(view.cgRelation, CG_RELATION); // inline size, so it fits the card
  const value = cg.huge ? `${cg.r.n < 0n ? "-" : ""}\\frac{n}{q}\\sqrt{s}` : `${cg.latex.nsq} = ${cg.latex.pq}`;
  renderTex(view.cgValue, `${braketLatex(cg.t)} = ${value}`, true);
  view.cgDecimal.textContent = cg.decimal;
};

const setStale = (view, stale) => {
  view.output.style.opacity = stale ? "0.4" : "1";
  view.copyLatex.disabled = stale;
  view.copyDecimal.disabled = stale;
};

const renderSymbol = (view, t) => renderTex(view.symbol, t ? threeJSymbolLatex(t) : GENERIC_SYMBOL, true);

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export const initThreeJ = (initial) => {
  const view = getView();
  const client = createWorkerClient();
  let latest = null;
  let requestId = 0;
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
    renderCg(view, result.cg);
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
    client.run("threej", { t, digits })
      .then((result) => id === requestId && showResult(result, digits))
      .catch((err) => id === requestId && showFailure(err));
  };

  const askToCompute = (t) => {
    stopPending();
    setStale(view, true);
    view.status.warn(
      `Large j (up to ${largestJ(t)}): the factorial table grows to several MB and this may take a moment.`,
      { label: "Compute", onClick: () => update({ force: true }) });
  };

  const showInvalid = () => {
    stopPending();
    renderSymbol(view, null);
    setStale(view, true);
    view.status.clear();
  };

  const update = ({ force = false } = {}) => {
    started = true;
    const raw = readForm(view.form);
    saveSection("w3j", raw);
    const parsed = parseFields(raw, SPECS);
    const digits = parseIntegerField(raw.digits, DIGITS_MIN, DIGITS_MAX);
    showFieldErrors(view.form, parsed.errors, digits);
    if (!parsed.ok || !digits.ok) return showInvalid();
    const t = FIELDS.map((name) => parsed.values[name]);
    renderSymbol(view, t);
    if (largestJ(t) > WIGXJ_WARN_J && !force) return askToCompute(t);
    compute(t, digits.value);
  };

  const loadExample = (text) => {
    text.split(",").forEach((value, i) => (view.form.elements[FIELDS[i]].value = value));
    update({ force: true });
  };

  const toggleCg = () => {
    saveSection("w3j", { cg: view.showCg.checked ? "1" : "0" });
    if (latest) renderCg(view, latest.cg);
  };

  const debouncedUpdate = debounce(update, 150);

  view.form.addEventListener("input", (event) => {
    if (event.target.name === "tex") saveSection("w3j", { tex: event.target.value });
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
  view.showCg.addEventListener("change", toggleCg);
  view.copyLatex.addEventListener("click", () =>
    latest && copyWithFeedback(view.copyLatex, latest.latex[radioValue(view.form, "tex") ?? "nsq"]));
  view.copyDecimal.addEventListener("click", () => latest && copyWithFeedback(view.copyDecimal, latest.decimal));

  fillForm(view, initial);
  setStale(view, true);

  return {
    onShow: () => started || update(),
    cancel: () => client.cancel(),
  };
};
