// Promise wrapper around one Web Worker.
// One job at a time: starting a new job cancels the running one
// (the worker is terminated and respawned, which is the only way to stop
// a synchronous BigInt loop). Each UI feature gets its own client, so a
// long table build never blocks the calculator.

export const CANCELLED = "cancelled";

const spawnWorker = () =>
  new Worker(new URL("./cg.worker.js", import.meta.url), { type: "module" });

const cancelledError = () => Object.assign(new Error("Cancelled"), { code: CANCELLED });

export const isCancelled = (err) => err?.code === CANCELLED;

export const createWorkerClient = () => {
  let worker = null;
  let current = null; // { id, resolve, reject, onProgress }
  let nextId = 1;

  const finish = (settle) => {
    const job = current;
    current = null;
    settle(job);
  };

  const handleMessage = ({ data }) => {
    if (!current || data.id !== current.id) return;
    if (data.kind === "progress") return current.onProgress?.(data.done, data.total, data.item);
    if (data.kind === "result") return finish((job) => job.resolve(data.data));
    finish((job) => job.reject(new Error(data.message)));
  };

  const handleCrash = (event) => {
    worker = null;
    if (current) finish((job) => job.reject(new Error(event.message || "Worker crashed")));
  };

  const ensureWorker = () => {
    if (worker) return worker;
    worker = spawnWorker();
    worker.onmessage = handleMessage;
    worker.onerror = handleCrash;
    return worker;
  };

  const cancel = () => {
    if (!current) return;
    worker?.terminate();
    worker = null;
    finish((job) => job.reject(cancelledError()));
  };

  const run = (type, payload, onProgress) => {
    cancel();
    const id = nextId++;
    return new Promise((resolve, reject) => {
      current = { id, resolve, reject, onProgress };
      ensureWorker().postMessage({ id, type, payload });
    });
  };

  return { run, cancel, isBusy: () => current !== null };
};
