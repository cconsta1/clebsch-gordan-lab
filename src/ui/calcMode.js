// Switch between the Clebsch-Gordan and 3j calculators inside the Calculator tab.
// They are two notations for one coupling, so the quantum numbers carry across:
// j3 = J and m3 = -M.

import { $, radioValue, setRadio } from "./dom.js";
import { saveSection, checkpoint } from "./urlSync.js";

// calculators: { cg: feature, "3j": feature }, as returned by initCoefficientForm
export const initCalcMode = (initialMode, calculators) => {
  const form = $("#calc-mode");
  const panels = { cg: $("#calc-form"), "3j": $("#w3j-form") };
  let mode = initialMode;

  const show = (next) => {
    mode = next;
    for (const [name, panel] of Object.entries(panels)) panel.hidden = name !== mode;
    calculators[mode].onShow();
  };

  form.addEventListener("change", () => {
    const next = radioValue(form, "calc-mode");
    const t = calculators[mode].toCg();
    checkpoint();
    calculators[mode].cancel();
    if (t) calculators[next].fromCg(t, calculators[mode].digits());
    saveSection("calc", { mode: next });
    show(next);
  });
  setRadio(form, "calc-mode", initialMode);

  // The Calculator tab behaves like whichever calculator is visible
  return {
    onShow: () => show(mode),
    cancel: () => calculators[mode].cancel(),
    restore: ({ calc, w3j }) => {
      calculators.cg.restore(calc);
      calculators["3j"].restore(w3j);
      mode = calc.mode;
      setRadio(form, "calc-mode", mode);
    },
  };
};
