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

export const debounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};

// Show or clear a message under an input; kind is "error", "warn" or ""
export const setFieldMessage = (input, message, kind) => {
  const msg = document.getElementById(`${input.id}-msg`);
  if (msg) {
    msg.textContent = message ?? "";
    msg.dataset.kind = kind ?? "";
  }
  input.setAttribute("aria-invalid", kind === "error" ? "true" : "false");
  input.dataset.warn = kind === "warn" ? "true" : "false";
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

// Temporarily change a button label, e.g. to "Copied"
export const flashLabel = (button, text, ms = 1200) => {
  const original = button.dataset.html ?? button.innerHTML;
  button.dataset.html = original;
  button.textContent = text;
  setTimeout(() => (button.innerHTML = original), ms);
};

export const copyWithFeedback = async (button, text) =>
  flashLabel(button, (await copyText(text)) ? "Copied" : "Copy failed");

// Short message at the bottom of the screen
export const toast = (text, ms = 1600) => {
  const el = h("div", {
    role: "status",
    class: "fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-sm text-surface shadow-lg",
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
