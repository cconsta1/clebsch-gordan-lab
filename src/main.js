// Entry point: wires the features to the tabs, theme, and URL state.

import "katex/dist/katex.min.css";
import "./style.css";

import { $, copyText, toast } from "./ui/dom.js";
import { renderStaticTex } from "./ui/tex.js";
import { initTheme } from "./ui/theme.js";
import { initTabs } from "./ui/tabs.js";
import { getState, saveTab, shareUrl } from "./ui/urlSync.js";
import { initCalculator } from "./ui/calculator.js";
import { initThreeJ } from "./ui/threej.js";
import { initCalcMode } from "./ui/calcMode.js";
import { initTable } from "./ui/table.js";
import { initPrecision } from "./ui/precision.js";
import { initBenchmark, initHowItWorks } from "./ui/benchmark.js";
import { initCoupling } from "./ui/coupling.js";

const state = getState();

// Several features sharing one tab
const together = (...features) => ({
  onShow: () => features.forEach((f) => f.onShow()),
  cancel: () => features.forEach((f) => f.cancel()),
});

// Theory content is static HTML; its formulas are rendered once here
renderStaticTex();

const features = {
  calculator: initCalcMode(state.calc.mode, { cg: initCalculator(state.calc), "3j": initThreeJ(state.w3j) }),
  table: initTable(state.table),
  precision: together(initPrecision(state.precision), initBenchmark(), initHowItWorks()),
  coupling: initCoupling(state.coupling),
  theory: { onShow: () => {}, cancel: () => {} },
};

let activeTab = state.tab;

initTheme($("#theme-toggle"));

initTabs(state.tab, (tab) => {
  activeTab = tab;
  saveTab(tab);
  features[tab].onShow();
});

// Esc cancels the running job of the visible tab, wherever focus is
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") features[activeTab].cancel();
});

$("#share-link").addEventListener("click", async () => {
  toast((await copyText(shareUrl())) ? "Link to this view copied" : "Could not copy the link");
});
