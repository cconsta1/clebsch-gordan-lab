// Feature 3: precision lab. Float vs exact as j grows (reproduces precisionDemo).

import { $, h, setFieldMessage } from "./dom.js";
import { createStatus } from "./status.js";
import { createErrorChart } from "./chart.js";
import { saveSection } from "./urlSync.js";
import { createWorkerClient, isCancelled } from "../worker/client.js";
import { parseIntegerList } from "../core/parse.js";
import { PRECISION_JS, mergeJs } from "../core/precision.js";
import { sci } from "../core/logScale.js";
import { PRECISION_MAX_J } from "../core/limits.js";

const getView = () => ({
  form: $("#precision-form"),
  extra: $("#precision-extra"),
  rows: $("#precision-rows"),
  chart: createErrorChart($("#precision-chart")),
  status: createStatus($("#precision-status")),
});

const formatMs = (ms) => (ms < 1 ? "< 1 ms" : `${ms.toFixed(0)} ms`);

const errorCell = (absError) => {
  if (absError === 0) return h("td", { class: "text-muted" }, ["0 (exact match)"]);
  const cell = h("td", { class: "whitespace-nowrap tabular-nums" }, [sci(absError)]);
  if (!(absError <= 1)) cell.append(h("span", { class: "ml-2 font-medium text-danger" }, ["meaningless"]));
  return cell;
};

const rowElement = (row) =>
  h("tr", {}, [
    h("td", { class: "tabular-nums" }, [String(row.j)]),
    h("td", { class: "tabular-nums text-muted" }, [String(row.m)]),
    h("td", { class: "font-mono" }, [row.exactDecimal]),
    h("td", { class: "font-mono" }, [row.float.toPrecision(17)]),
    errorCell(row.absError),
    h("td", { class: "tabular-nums text-muted" }, [formatMs(row.ms)]),
  ]);

export const initPrecision = (initial) => {
  const view = getView();
  const client = createWorkerClient();
  let requestId = 0;
  let started = false;

  const showFailure = (err) => {
    if (isCancelled(err)) view.status.info("Cancelled. The rows computed so far are kept.");
    else view.status.error(`Comparison failed: ${err.message}`);
  };

  const readExtra = () => {
    saveSection("precision", { extra: view.extra.value });
    const parsed = parseIntegerList(view.extra.value, PRECISION_MAX_J);
    setFieldMessage(view.extra, parsed.error, parsed.ok ? "" : "error");
    return parsed;
  };

  // Rows stream in from the worker one j at a time
  const run = () => {
    started = true;
    const parsed = readExtra();
    if (!parsed.ok) return;
    const js = mergeJs(PRECISION_JS, parsed.values);
    const xDomain = [js[0], js.at(-1)];
    const rows = [];
    const id = ++requestId;
    const cancel = () => client.cancel();
    view.rows.replaceChildren();
    view.chart.render(rows, xDomain);
    view.status.busy("Computing", cancel);
    const onRow = (done, total, row) => {
      if (id !== requestId || !row) return;
      rows.push(row);
      view.rows.append(rowElement(row));
      view.chart.render(rows, xDomain);
      view.status.progress(done, total, "Comparing j values", cancel);
    };
    client.run("precision", { js }, onRow)
      .then(() => id === requestId && view.status.clear())
      .catch((err) => id === requestId && showFailure(err));
  };

  view.form.addEventListener("submit", (event) => {
    event.preventDefault();
    run();
  });
  view.extra.addEventListener("input", readExtra);
  view.extra.value = initial.extra;

  return {
    onShow: () => started || run(),
    cancel: () => client.cancel(),
    restore: ({ extra }) => {
      if (view.extra.value === extra) return;
      view.extra.value = extra;
      started = false;
    },
  };
};
