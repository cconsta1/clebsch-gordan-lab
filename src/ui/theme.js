// Light/dark theme. Follows the system setting until the user picks one,
// then remembers the choice in localStorage. index.html applies it before paint.

const STORAGE_KEY = "theme";

const readSaved = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const save = (theme) => {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // storage blocked: the choice lasts for this page view only
  }
};

const systemQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

const isDark = () => document.documentElement.classList.contains("dark");

const apply = (dark, button) => {
  document.documentElement.classList.toggle("dark", dark);
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  button.setAttribute("aria-label", label);
  button.title = label;
  window.dispatchEvent(new CustomEvent("themechange"));
};

export const initTheme = (button) => {
  apply(isDark(), button);
  button.addEventListener("click", () => {
    const dark = !isDark();
    save(dark ? "dark" : "light");
    apply(dark, button);
  });
  systemQuery().addEventListener("change", (event) => {
    if (!readSaved()) apply(event.matches, button);
  });
};
