// Accessible tabs (WAI-ARIA tabs pattern, automatic activation).
// Arrow keys move between tabs, Home/End jump to the first/last.

import { $, $$ } from "./dom.js";

const KEY_STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

const panelFor = (tab) => document.getElementById(tab.getAttribute("aria-controls"));

const select = (tabs, active) => {
  for (const tab of tabs) {
    const selected = tab === active;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panelFor(tab).hidden = !selected;
  }
};

const targetForKey = (tabs, current, key) => {
  if (key === "Home") return tabs[0];
  if (key === "End") return tabs.at(-1);
  const step = KEY_STEP[key];
  if (!step) return null;
  return tabs[(tabs.indexOf(current) + step + tabs.length) % tabs.length];
};

// onChange(name) runs for the initial tab and whenever the user picks another one.
// Returns select(name), which switches without calling onChange.
export const initTabs = (initialName, onChange) => {
  const tabs = $$('[role="tab"]');
  const named = (name) => $(`[role="tab"][data-tab="${name}"]`) ?? tabs[0];
  const activate = (tab) => {
    if (tab.getAttribute("aria-selected") === "true") return;
    select(tabs, tab);
    onChange(tab.dataset.tab);
  };
  for (const tab of tabs) {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (event) => {
      const target = targetForKey(tabs, tab, event.key);
      if (!target) return;
      event.preventDefault();
      target.focus();
      activate(target);
    });
  }
  activate(named(initialName));
  return (name) => select(tabs, named(name));
};
