// Feature 2: the full coupling table for j1 x j2, with CSV and LaTeX export.

import { $, h, debounce, showGroupErrors, downloadText, radioValue, setRadio } from "./dom.js";
import { createStatus } from "./status.js";
import { saveSection } from "./urlSync.js";
import { blockHtml, stateGroupHtml, groupLabel } from "./tableRender.js";
import { createWorkerClient, isCancelled } from "../worker/client.js";
import { parseFields } from "../core/parse.js";
import { spinText } from "../core/format.js";
import { spinToString } from "../core/spin.js";
import { countCells, groupByJ } from "../core/table.js";
import { TABLE_WARN_J, TABLE_MAX_J, TABLE_KATEX_MAX_CELLS, TABLE_ALL_BLOCKS_MAX_CELLS } from "../core/limits.js";

const SPEC = { nonNegative: true, maxJ: TABLE_MAX_J };
const SPECS = { j1: SPEC, j2: SPEC };
const NAMES = { j1: "j₁", j2: "j₂" };
const INCOMPLETE_DELAY_MS = 700;

const getView = () => ({
  form: $("#table-form"),
  message: $("#table-msg"),
  csv: $("#table-csv"),
  latex: $("#table-latex"),
  pickerRow: $("#table-picker-row"),
  picker: $("#table-pick"),
  summary: $("#table-summary"),
  output: $("#table-output"),
  status: createStatus($("#table-status")),
});

const readForm = (form) => ({
  j1: form.elements.j1.value,
  j2: form.elements.j2.value,
  view: radioValue(form, "view") ?? "m",
});

const fillForm = (form, values) => {
  form.elements.j1.value = values.j1;
  form.elements.j2.value = values.j2;
  setRadio(form, "view", values.view);
};

const isSameTable = (table, tj1, tj2) => table && table.tj1 === tj1 && table.tj2 === tj2;

const fileStem = (table) =>
  `clebsch-gordan_${spinToString(table.tj1).replace("/", "-")}_x_${spinToString(table.tj2).replace("/", "-")}`;

const summaryText = (table, cells) => {
  const Jmax = table.tj1 + table.tj2, Jmin = Math.abs(table.tj1 - table.tj2);
  return `${spinText(table.tj1)} ⊗ ${spinText(table.tj2)}: J = ${spinText(Jmin)} … ${spinText(Jmax)}, ` +
    `${cells.toLocaleString("en")} coefficients in ${table.blocks.length} blocks. Hover over a value for its decimal.`;
};

// Groups for the current view: textbook M blocks, or |J M> expansions per J
const groupsFor = (table, mode) => (mode === "m" ? table.blocks : groupByJ(table));

// Starts in the middle (M = 0 in the M view), the most interesting block
const fillPicker = (picker, groups, mode) => {
  picker.replaceChildren(...groups.map((group, i) => h("option", { value: String(i) }, [groupLabel(group, mode)])));
  picker.value = String(Math.floor(groups.length / 2));
};

const renderGroups = (output, groups, mode, useTex) => {
  const html = mode === "m" ? groups.map((g) => blockHtml(g, useTex)) : groups.map((g) => stateGroupHtml(g, useTex));
  output.innerHTML = html.join("");
};

export const initTable = (initial) => {
  const view = getView();
  const client = createWorkerClient();
  let table = null;
  let pickerKey = null; // which table + grouping the picker options belong to
  let requestId = 0;
  let started = false;

  const setExportsEnabled = (enabled) => {
    view.csv.disabled = !enabled;
    view.latex.disabled = !enabled;
  };

  // A table for other j values than the ones typed is hidden, not dimmed
  const setStale = (stale) => {
    for (const el of [view.output, view.summary]) el.hidden = stale;
    if (stale) view.pickerRow.hidden = true;
    setExportsEnabled(!stale && table !== null);
  };

  const render = () => {
    const mode = radioValue(view.form, "view") ?? "m";
    const cells = countCells(table);
    const groups = groupsFor(table, mode);
    const paged = cells > TABLE_ALL_BLOCKS_MAX_CELLS;
    view.summary.textContent = summaryText(table, cells);
    view.pickerRow.hidden = !paged;
    const key = `${table.tj1},${table.tj2},${mode}`;
    if (paged && key !== pickerKey) fillPicker(view.picker, groups, mode);
    pickerKey = paged ? key : null;
    const shown = paged ? [groups[Number(view.picker.value) || 0]] : groups;
    renderGroups(view.output, shown, mode, cells <= TABLE_KATEX_MAX_CELLS);
    setStale(false);
  };

  const showFailure = (err) => {
    setStale(true);
    if (isCancelled(err)) view.status.info("Build cancelled.", { label: "Build table", onClick: () => update({ force: true }) });
    else view.status.error(`Could not build the table: ${err.message}`);
  };

  const build = (tj1, tj2) => {
    const id = ++requestId;
    const cancel = () => client.cancel();
    setExportsEnabled(false);
    view.status.busy("Building table", cancel, () => setStale(true));
    client.run("table", { tj1, tj2 }, (done, total) => id === requestId && view.status.progress(done, total, "Building M blocks", cancel))
      .then((result) => {
        if (id !== requestId) return;
        table = result;
        view.status.clear();
        render();
      })
      .catch((err) => id === requestId && showFailure(err));
  };

  const stopPending = () => {
    requestId++;
    client.cancel();
  };

  const askToBuild = (tj1, tj2) => {
    stopPending();
    setStale(true);
    view.status.warn(`Large table (j up to ${Math.max(tj1, tj2) / 2}): this may take a few seconds.`,
      { label: "Build table", onClick: () => update({ force: true }) });
  };

  const update = ({ force = false, settled = force } = {}) => {
    debouncedUpdate.cancel();
    settledUpdate.cancel();
    started = true;
    const raw = readForm(view.form);
    saveSection("table", raw);
    const parsed = parseFields(raw, SPECS);
    if (parsed.incomplete && !settled) return settledUpdate();
    showGroupErrors(view.message, view.form, parsed.errors, NAMES);
    if (!parsed.ok) return showInvalid();
    const { j1: tj1, j2: tj2 } = parsed.values;
    if (isSameTable(table, tj1, tj2) && !client.isBusy()) return rerender();
    if (Math.max(tj1, tj2) > 2 * TABLE_WARN_J && !force) return askToBuild(tj1, tj2);
    build(tj1, tj2);
  };

  const showInvalid = () => {
    stopPending();
    setStale(true);
    view.status.clear();
  };

  // Same j1, j2: only the view (M or J grouping) changed, no need to recompute
  const rerender = () => {
    stopPending();
    view.status.clear();
    render();
  };

  const exportAs = (format) => {
    if (!table) return;
    const { tj1, tj2 } = table;
    const [ext, type] = format === "csv" ? ["csv", "text/csv"] : ["tex", "application/x-tex"];
    client.run("tableExport", { tj1, tj2, format, style: "frac", digits: 20 })
      .then((text) => downloadText(`${fileStem(table)}.${ext}`, text, type))
      .catch((err) => isCancelled(err) || view.status.error(`Export failed: ${err.message}`));
  };

  const debouncedUpdate = debounce(() => update(), 200);
  const settledUpdate = debounce(() => update({ settled: true }), INCOMPLETE_DELAY_MS);

  view.form.addEventListener("input", (event) => (event.target.name === "view" ? update() : debouncedUpdate()));
  view.form.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.target.tagName !== "INPUT") return;
    event.preventDefault();
    update({ force: true });
  });
  view.form.addEventListener("submit", (event) => event.preventDefault());
  view.picker.addEventListener("change", render);
  view.csv.addEventListener("click", () => exportAs("csv"));
  view.latex.addEventListener("click", () => exportAs("latex"));

  fillForm(view.form, initial);

  return {
    onShow: () => started || update({ settled: true }),
    cancel: () => client.cancel(),
    restore: (values) => {
      stopPending();
      fillForm(view.form, values);
      started = false;
    },
  };
};
