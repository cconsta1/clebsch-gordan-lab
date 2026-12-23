// Entry point: wires the features to the tabs, theme, and URL state.

import "katex/dist/katex.min.css";
import "./style.css";

import { $, copyText, toast } from "./ui/dom.js";
import { renderStaticTex } from "./ui/tex.js";
import { initTheme } from "./ui/theme.js";
import { initTabs } from "./ui/tabs.js";
import { getState, saveTab, shareUrl, checkpoint, initHistory } from "./ui/urlSync.js";
import { initCalculator } from "./ui/calculator.js";
import { initThreeJ } from "./ui/threej.js";
import { initCalcMode } from "./ui/calcMode.js";
import { initTable } from "./ui/table.js";
import { initPrecision } from "./ui/precision.js";
import { initBenchmark, initHowItWorks } from "./ui/benchmark.js";
import { initCoupling } from "./ui/coupling.js";

const state = getState();
const initialHash = window.location.hash.slice(1);

// Several features sharing one tab
const together = (...features) => ({
  onShow: () => features.forEach((f) => f.onShow()),
  cancel: () => features.forEach((f) => f.cancel()),
  restore: (values) => features.forEach((f) => f.restore?.(values)),
});

// Theory content is static HTML; its formulas are rendered once here
renderStaticTex();

const features = {
  calculator: initCalcMode(state.calc.mode, { cg: initCalculator(state.calc), "3j": initThreeJ(state.w3j) }),
  table: initTable(state.table),
  precision: together(initPrecision(state.precision), initBenchmark(), initHowItWorks()),
  coupling: initCoupling(state.coupling),
  theory: { onShow: () => {}, cancel: () => {}, restore: () => {} },
};

let activeTab = null;

initTheme($("#theme-toggle"));

const selectTab = initTabs(state.tab, (tab) => {
  if (activeTab !== null) checkpoint();
  activeTab = tab;
  saveTab(tab);
  features[tab].onShow();
});

// Back and Forward undo examples, tab changes and calculator switches
initHistory((restored) => {
  features.calculator.restore(restored);
  for (const name of ["table", "precision", "coupling"]) features[name].restore(restored[name]);
  activeTab = restored.tab;
  selectTab(activeTab);
  features[activeTab].onShow();
});

// Links to a Theory section open that tab and scroll to the heading. They are real
// links, so they also work in a new tab.
const showTheory = (id) => {
  const heading = document.getElementById(id);
  if (!heading) return;
  heading.scrollIntoView();
  heading.focus({ preventScroll: true });
};

for (const link of document.querySelectorAll("[data-theory]"))
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    $("#tab-theory").click();
    showTheory(link.dataset.theory);
  });

if (state.tab === "theory" && initialHash) showTheory(initialHash);

// Esc cancels the running job of the visible tab, wherever focus is
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") features[activeTab].cancel();
});

$("#share-link").addEventListener("click", async () => {
  toast((await copyText(shareUrl())) ? "Link to this view copied" : "The browser blocked the clipboard. Copy the address bar instead.");
});
