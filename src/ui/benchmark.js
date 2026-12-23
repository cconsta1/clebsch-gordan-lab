// Precision lab: live benchmark of the old (BigInt factorials) and new
// (prime factorisation) exact methods, plus the "how it works" figure.

import { $, h } from "./dom.js";
import { createStatus } from "./status.js";
import { createBenchChart, legend, formatUs } from "./benchChart.js";
import { primeBarsSvg } from "./primeBars.js";
import { createWorkerClient, isCancelled } from "../worker/client.js";
import { BENCH_JS } from "../core/bench.js";
import { quotientDemo } from "../core/wigxj/demo.js";
import { BENCH_MIN_MS, BENCH_MAX_SAMPLES } from "../core/limits.js";

const rowElement = (r) =>
  h("tr", {}, [
    h("td", { class: "tabular-nums" }, [String(r.j)]),
    h("td", { class: "tabular-nums text-muted" }, [String(r.samples)]),
    h("td", { class: "tabular-nums" }, [formatUs(r.oldUs)]),
    h("td", { class: "tabular-nums" }, [formatUs(r.newUs)]),
    h("td", { class: "tabular-nums font-medium" }, [`${r.speedup.toFixed(1)}×`]),
    h("td", { class: "tabular-nums text-muted" }, [`${(r.tableBytes / 1e6).toFixed(1)} MB`]),
    h("td", {}, [r.agree ? "yes" : h("span", { class: "font-medium text-danger" }, ["no"])]),
  ]);

export const initBenchmark = () => {
  const client = createWorkerClient();
  const status = createStatus($("#bench-status"));
  const chart = createBenchChart($("#bench-chart"));
  const body = $("#bench-rows");
  const domain = [BENCH_JS[0], BENCH_JS.at(-1)];
  let requestId = 0;

  const run = () => {
    const id = ++requestId;
    const rows = [];
    const cancel = () => client.cancel();
    body.replaceChildren();
    $("#bench-results").hidden = false;
    chart.render(rows, domain);
    status.busy("Timing", cancel);
    const onRow = (done, total, row) => {
      if (id !== requestId || !row) return;
      rows.push(row);
      body.append(rowElement(row));
      chart.render(rows, domain);
      status.progress(done, total, "Timing both methods", cancel);
    };
    client.run("benchmark", { js: BENCH_JS, minMs: BENCH_MIN_MS, maxSamples: BENCH_MAX_SAMPLES }, onRow)
      .then(() => id === requestId && status.clear())
      .catch((err) => id === requestId && status.info(isCancelled(err) ? "Benchmark cancelled." : `Benchmark failed: ${err.message}`));
  };

  $("#bench-legend").replaceChildren(legend());
  $("#bench-run").addEventListener("click", run);
  return { onShow: () => {}, cancel: () => client.cancel() };
};

// 12! / (5! 7!) as bars; computed on the main thread (tiny)
export const initHowItWorks = () => {
  let drawn = false;
  const draw = () => {
    const demo = quotientDemo(12, [5, 7]);
    $("#how-bars").innerHTML = primeBarsSvg(demo.primes, [
      { label: "12!", exponents: demo.numerator, color: "var(--chart-series)" },
      { label: "5! · 7!", exponents: demo.denominator, color: "var(--chart-series-2)" },
      { label: `quotient = ${demo.value}`, exponents: demo.quotient, color: "var(--chart-series)" },
    ]);
    drawn = true;
  };
  return { onShow: () => drawn || draw(), cancel: () => {} };
};
