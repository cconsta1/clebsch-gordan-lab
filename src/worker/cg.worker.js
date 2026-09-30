// Web Worker entry. Messages in:  { id, type, payload }
// Messages out: { id, kind: "progress", done, total, item }
//               { id, kind: "result", data }
//               { id, kind: "error", message }

import { runJob } from "./jobs.js";

const MIN_PROGRESS_INTERVAL_MS = 50;

// Throttled progress reporter; always sends the final step and any row item
const progressReporter = (id) => {
  let last = 0;
  return (done, total, item) => {
    const t = performance.now();
    if (item === undefined && done < total && t - last < MIN_PROGRESS_INTERVAL_MS) return;
    last = t;
    self.postMessage({ id, kind: "progress", done, total, item });
  };
};

self.onmessage = ({ data }) => {
  const { id, type, payload } = data;
  try {
    const result = runJob(type, payload, progressReporter(id));
    self.postMessage({ id, kind: "result", data: result });
  } catch (err) {
    self.postMessage({ id, kind: "error", message: err?.message ?? String(err) });
  }
};
