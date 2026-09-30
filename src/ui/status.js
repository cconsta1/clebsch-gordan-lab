// A status area for long jobs: large-j warning, spinner with elapsed time,
// progress bar, errors. One per feature. Returns plain functions (no class).

import { h } from "./dom.js";

const SPINNER_DELAY_MS = 200; // fast jobs never flash a spinner

const formatElapsed = (ms) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);

const cancelButton = (onCancel) => {
  const button = h("button", { type: "button", class: "btn ml-auto py-1 text-xs" }, ["Cancel (Esc)"]);
  button.addEventListener("click", onCancel);
  return button;
};

export const createStatus = (container) => {
  let timer = null;
  let startedAt = 0;
  let progressView = null; // the live progress row, if one is showing

  const stopTimer = () => {
    clearInterval(timer);
    clearTimeout(timer);
    timer = null;
  };

  const show = (...nodes) => {
    progressView = null;
    container.replaceChildren(...nodes);
  };

  const clear = () => {
    stopTimer();
    show();
  };

  const note = (kind, text, action) => {
    stopTimer();
    const children = [h("span", {}, [text])];
    if (action) {
      const button = h("button", { type: "button", class: "btn btn-primary ml-auto py-1 text-xs" }, [action.label]);
      button.addEventListener("click", action.onClick);
      children.push(button);
    }
    show(h("div", { class: `note note-${kind} mt-3 flex flex-wrap items-center gap-3`, role: "status" }, children));
  };

  const busyRow = (label, onCancel) => {
    const elapsed = h("span", { class: "tabular-nums text-faint" });
    const row = h("div", { class: "mt-3 flex items-center gap-3 text-sm text-muted", role: "status" }, [
      h("span", { class: "spinner", "aria-hidden": "true" }), h("span", {}, [label]), elapsed,
    ]);
    if (onCancel) row.append(cancelButton(onCancel));
    return { row, elapsed };
  };

  // Spinner + elapsed time, shown only if the job takes longer than SPINNER_DELAY_MS
  const busy = (label, onCancel) => {
    stopTimer();
    startedAt = performance.now();
    timer = setTimeout(() => {
      const { row, elapsed } = busyRow(label, onCancel);
      show(row);
      timer = setInterval(() => (elapsed.textContent = formatElapsed(performance.now() - startedAt)), 100);
    }, SPINNER_DELAY_MS);
  };

  const progressRow = (onCancel) => {
    const text = h("span");
    const fill = h("div", { style: "width:0%" });
    const bar = h("div", { class: "progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100" }, [fill]);
    const top = h("div", { class: "flex items-center gap-3 text-sm text-muted" }, [text]);
    if (onCancel) top.append(cancelButton(onCancel));
    return { root: h("div", { class: "mt-3 space-y-2" }, [top, bar]), text, bar, fill };
  };

  // Built once per job and updated in place, so the Cancel button stays clickable.
  // Call busy() first; like the spinner, the bar only appears for slow jobs.
  const progress = (done, total, label, onCancel) => {
    if (!progressView && performance.now() - startedAt < SPINNER_DELAY_MS) return;
    if (!progressView) {
      stopTimer();
      const view = progressRow(onCancel);
      show(view.root);
      progressView = view;
    }
    const pct = total ? Math.round((100 * done) / total) : 0;
    progressView.text.textContent = `${label} ${done} / ${total}`;
    progressView.fill.style.width = `${pct}%`;
    progressView.bar.setAttribute("aria-valuenow", String(pct));
  };

  return {
    clear,
    busy,
    progress,
    warn: (text, action) => note("warn", text, action),
    error: (text) => note("danger", text),
    info: (text) => note("info", text),
  };
};
