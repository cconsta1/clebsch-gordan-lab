// A status area for long jobs: large-j warning, elapsed time, progress bar,
// errors. One per feature. Returns plain functions (no class).

import { h } from "./dom.js";

const BUSY_DELAY_MS = 200; // fast jobs never flash a status

const formatElapsed = (ms) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);

const actionButton = (label, onClick, kind = "") => {
  const button = h("button", { type: "button", class: `btn ${kind}` }, [label]);
  button.addEventListener("click", onClick);
  return button;
};

const cancelButton = (onCancel) => actionButton("Cancel (Esc)", onCancel);

export const createStatus = (container) => {
  let timer = null;
  let startedAt = 0;
  let progressView = null; // the live progress row, if one is showing

  // Always present, so screen readers announce what is put into it. Focusable by
  // script, so focus has somewhere to stay when a clicked button is replaced.
  container.setAttribute("role", "status");
  container.tabIndex = -1;
  container.classList.add("status");

  const stopTimer = () => {
    clearInterval(timer);
    clearTimeout(timer);
    timer = null;
  };

  const show = (...nodes) => {
    progressView = null;
    const hadFocus = container.contains(document.activeElement);
    container.replaceChildren(...nodes);
    if (hadFocus) container.focus({ preventScroll: true });
  };

  const clear = () => {
    stopTimer();
    show();
  };

  const note = (kind, text, action) => {
    stopTimer();
    const children = [h("p", {}, [text])];
    if (action) children.push(actionButton(action.label, action.onClick, "btn-primary"));
    show(h("div", { class: `note note-${kind}` }, children));
  };

  const busyRow = (label, onCancel) => {
    const elapsed = h("span", { class: "tabular-nums", "aria-hidden": "true" });
    const row = h("div", { class: "status-row" }, [h("span", {}, [label]), elapsed]);
    if (onCancel) row.append(cancelButton(onCancel));
    return { row, elapsed };
  };

  // Label + elapsed time, shown only if the job takes longer than BUSY_DELAY_MS
  const busy = (label, onCancel, onSlow = () => {}) => {
    stopTimer();
    startedAt = performance.now();
    timer = setTimeout(() => {
      const { row, elapsed } = busyRow(label, onCancel);
      show(row);
      onSlow();
      timer = setInterval(() => (elapsed.textContent = formatElapsed(performance.now() - startedAt)), 100);
    }, BUSY_DELAY_MS);
  };

  const progressRow = (label, onCancel) => {
    const count = h("span", { class: "tabular-nums", "aria-hidden": "true" });
    const fill = h("div", { style: "width:0%" });
    const bar = h("div", { class: "progress", role: "progressbar", "aria-label": label, "aria-valuemin": "0", "aria-valuemax": "100" }, [fill]);
    const top = h("div", { class: "status-row" }, [h("span", {}, [label]), count]);
    if (onCancel) top.append(cancelButton(onCancel));
    return { root: h("div", { class: "space-y-2" }, [top, bar]), count, bar, fill };
  };

  // Built once per job and updated in place, so the Cancel button stays clickable.
  // Call busy() first; like the elapsed time, the bar only appears for slow jobs.
  const progress = (done, total, label, onCancel) => {
    if (!progressView && performance.now() - startedAt < BUSY_DELAY_MS) return;
    if (!progressView) {
      stopTimer();
      const view = progressRow(label, onCancel);
      show(view.root);
      progressView = view;
    }
    const pct = total ? Math.round((100 * done) / total) : 0;
    progressView.count.textContent = `${done} / ${total}`;
    progressView.fill.style.width = `${pct}%`;
    progressView.bar.setAttribute("aria-valuenow", String(pct));
  };

  return {
    clear,
    busy,
    progress,
    warn: (text, action) => note("warn", text, action),
    error: (text, action) => note("danger", text, action),
    info: (text, action) => note("info", text, action),
  };
};
