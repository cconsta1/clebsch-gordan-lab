// Feature 4: identical particles in one shell. Two nucleons (jj coupling with
// isospin) and two equivalent electrons (LS terms), both via exchangePhase.

import { $, h } from "./dom.js";
import { renderTex, texToHtml } from "./tex.js";
import { createStatus } from "./status.js";
import { saveSection } from "./urlSync.js";
import { createWorkerClient, isCancelled } from "../worker/client.js";
import { spinToString, parseSpin } from "../core/spin.js";
import { ORBITAL_LETTERS, SPECTROSCOPIC_LETTERS } from "../core/coupling.js";
import { NUCLEON_MAX_TWICE_J, ELECTRON_MAX_L } from "../core/limits.js";
import { DEFAULT_STATE } from "../core/urlState.js";

const getView = () => ({
  nucleonJ: $("#nucleon-j"),
  nucleonStatus: createStatus($("#nucleon-status")),
  nucleonSummary: $("#nucleon-summary"),
  nucleonRows: $("#nucleon-rows"),
  electronL: $("#electron-l"),
  electronStatus: createStatus($("#electron-status")),
  electronTerms: $("#electron-terms"),
  electronRows: $("#electron-rows"),
});

// ---------------------------------------------------------------------------
// Select options
// ---------------------------------------------------------------------------

const nucleonOptions = () => {
  const options = [];
  for (let tj = 1; tj <= NUCLEON_MAX_TWICE_J; tj += 2)
    options.push(h("option", { value: spinToString(tj) }, [`j = ${spinToString(tj)}`]));
  return options;
};

const electronOptions = () =>
  Array.from({ length: ELECTRON_MAX_L + 1 }, (_, l) =>
    h("option", { value: String(l) }, [`${ORBITAL_LETTERS[l]}²  (ℓ = ${l})`]));

// Use the saved value if the select has it, otherwise the default
const selectValue = (select, value, fallback) => {
  select.value = value;
  if (select.value !== value) select.value = fallback;
};

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const phaseBadge = (phase) =>
  h("span", { class: "chip pointer-events-none" }, [phase === 1 ? "symmetric (+1)" : "antisymmetric (−1)"]);

const allowedMark = (allowed) =>
  allowed
    ? h("span", { class: "font-medium text-ok", "aria-label": "allowed" }, ["✓ allowed"])
    : h("span", { class: "text-faint", "aria-label": "forbidden" }, ["—"]);

const summaryItem = (label, Js) => [
  h("dt", { class: "font-medium text-muted" }, [label]),
  h("dd", { class: "tabular-nums" }, [Js.length ? `J = ${Js.join(", ")}` : "none"]),
];

const renderNucleons = (view, result) => {
  view.nucleonSummary.replaceChildren(
    ...summaryItem("T = 1 (nn, pp, pn)", result.T1),
    ...summaryItem("T = 0 (pn only)", result.T0),
  );
  view.nucleonRows.replaceChildren(...result.rows.map((row) =>
    h("tr", {}, [
      h("td", { class: "tabular-nums" }, [String(row.J)]),
      h("td", {}, [phaseBadge(row.phase)]),
      h("td", {}, [allowedMark(row.allowedT1)]),
      h("td", {}, [allowedMark(row.allowedT0)]),
    ])));
};

// "3P" -> {}^{3}\mathrm{P}
const termTex = (label) => `{}^{${label.slice(0, -1)}}\\mathrm{${label.at(-1)}}`;

const termCell = (labels) => {
  const cell = h("td");
  cell.innerHTML = labels.map((label) => texToHtml(termTex(label))).join(", ");
  return cell;
};

const renderElectrons = (view, result) => {
  renderTex(view.electronTerms, result.terms.map(termTex).join(",\\;\\; "));
  view.electronRows.replaceChildren(...result.rows.map((row) =>
    h("tr", {}, [
      h("td", { class: "tabular-nums" }, [`${row.L} (${SPECTROSCOPIC_LETTERS[row.L]})`]),
      h("td", {}, [phaseBadge(row.phase)]),
      h("td", { class: "tabular-nums" }, [row.allowedS.map((S) => `S = ${S}`).join(", ") || "—"]),
      termCell(row.labels),
    ])));
};

// ---------------------------------------------------------------------------
// Controller: two independent workers so one demo never cancels the other
// ---------------------------------------------------------------------------

const runDemo = ({ client, status, type, payload, label, onResult }) => {
  const cancel = () => client.cancel();
  status.busy(`Computing ${label}…`, cancel);
  return client.run(type, payload, (done, total) => status.progress(done, total, label, cancel))
    .then((result) => {
      status.clear();
      onResult(result);
    })
    .catch((err) => {
      if (isCancelled(err)) status.info("Cancelled.");
      else status.error(`Failed: ${err.message}`);
    });
};

export const initCoupling = (initial) => {
  const view = getView();
  const nucleonClient = createWorkerClient();
  const electronClient = createWorkerClient();
  let started = false;

  const runNucleons = () => {
    saveSection("coupling", { j: view.nucleonJ.value });
    runDemo({
      client: nucleonClient, status: view.nucleonStatus, type: "nucleons",
      payload: { tj: parseSpin(view.nucleonJ.value) }, label: "J values",
      onResult: (result) => renderNucleons(view, result),
    });
  };

  const runElectrons = () => {
    saveSection("coupling", { l: view.electronL.value });
    runDemo({
      client: electronClient, status: view.electronStatus, type: "electrons",
      payload: { l: Number(view.electronL.value) }, label: "L values",
      onResult: (result) => renderElectrons(view, result),
    });
  };

  view.nucleonJ.replaceChildren(...nucleonOptions());
  view.electronL.replaceChildren(...electronOptions());
  selectValue(view.nucleonJ, initial.j, DEFAULT_STATE.coupling.j);
  selectValue(view.electronL, initial.l, DEFAULT_STATE.coupling.l);
  view.nucleonJ.addEventListener("change", runNucleons);
  view.electronL.addEventListener("change", runElectrons);

  return {
    onShow: () => {
      if (started) return;
      started = true;
      runNucleons();
      runElectrons();
    },
    cancel: () => {
      nucleonClient.cancel();
      electronClient.cancel();
    },
  };
};
