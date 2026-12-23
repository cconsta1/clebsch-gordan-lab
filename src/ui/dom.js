// Tiny DOM helpers. Nothing clever: selectors, element creation, timing, clipboard.

export const $ = (selector, root = document) => root.querySelector(selector);

export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// h("td", { class: "m", title: "x" }, ["text", childNode])
export const h = (tag, attrs = {}, children = []) => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    el.setAttribute(key, value === true ? "" : value);
  }
  el.append(...children);
  return el;
};

// Root font size relative to 16px: larger on wide screens and with a larger browser setting
export const rootScale = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;

// The returned function also has cancel(), to drop a call that is still waiting
export const debounce = (fn, ms) => {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
};

// Mark an input: kind is "error", "warn" or ""
export const setFieldState = (input, kind) => {
  input.setAttribute("aria-invalid", kind === "error" ? "true" : "false");
  input.dataset.warn = kind === "warn" ? "true" : "false";
};

// Show or clear a message under an input; kind is "error", "warn" or ""
export const setFieldMessage = (input, message, kind) => {
  const msg = document.getElementById(`${input.id}-msg`);
  if (msg) {
    msg.textContent = message ?? "";
    msg.dataset.kind = kind ?? "";
  }
  setFieldState(input, kind);
};

// One message line for a group of inputs. errors: { name: message }, names: { name: "j₁" }
export const showGroupErrors = (el, form, errors, names) => {
  for (const name of Object.keys(names)) setFieldState(form.elements[name], errors[name] ? "error" : "");
  el.replaceChildren(...Object.entries(errors).map(([name, message]) => h("span", {}, [`${names[name]}: ${message}`])));
};

// navigator.clipboard needs a secure context; fall back to a hidden textarea
const legacyCopy = (text) => {
  const area = h("textarea", { style: "position:fixed;opacity:0", "aria-hidden": "true" });
  area.value = text;
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
};

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopy(text);
  }
};

// Temporarily change a button label, e.g. to "Copied". The width is held, so
// neighbouring buttons do not move under the pointer.
const flashLabel = (button, text, ms = 1200) => {
  const original = button.dataset.label ?? button.textContent;
  button.dataset.label = original;
  button.style.minWidth = `${button.offsetWidth}px`;
  button.textContent = text;
  setTimeout(() => {
    button.textContent = original;
    button.style.minWidth = "";
  }, ms);
};

const LONG_COPY = 200;

export const copyWithFeedback = async (button, text) => {
  const ok = await copyText(text);
  flashLabel(button, ok ? "Copied" : "Copy failed");
  if (!ok) toast("The browser blocked the clipboard.");
  else if (text.length > LONG_COPY) toast(`Copied ${text.length.toLocaleString("en")} characters`);
};

// Short message at the bottom of the screen
export const toast = (text, ms = 1600) => {
  const el = h("div", {
    role: "status",
    class: "toast",
  }, [text]);
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
};

export const downloadText = (filename, text, type = "text/plain") => {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = h("a", { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const radioValue = (form, name) => form.querySelector(`input[name="${name}"]:checked`)?.value;

export const setRadio = (form, name, value) => {
  const input = form.querySelector(`input[name="${name}"][value="${value}"]`);
  if (input) input.checked = true;
};
