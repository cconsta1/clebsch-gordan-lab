// Switch between the Clebsch-Gordan and 3j calculators inside the Calculator tab.

import { $, radioValue, setRadio } from "./dom.js";
import { saveSection } from "./urlSync.js";

// calculators: { cg: feature, "3j": feature }, each with onShow() and cancel()
export const initCalcMode = (initialMode, calculators) => {
  const form = $("#calc-mode");
  const panels = { cg: $("#calc-cg"), "3j": $("#calc-3j") };
  let mode = initialMode;

  const show = (next) => {
    mode = next;
    for (const [name, panel] of Object.entries(panels)) panel.hidden = name !== mode;
    calculators[mode].onShow();
  };

  form.addEventListener("change", () => {
    const next = radioValue(form, "calc-mode");
    saveSection("calc", { mode: next });
    show(next);
  });
  setRadio(form, "calc-mode", initialMode);

  // The Calculator tab behaves like whichever calculator is visible
  return {
    onShow: () => show(mode),
    cancel: () => calculators[mode].cancel(),
  };
};
