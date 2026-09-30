// Loads reference/cg.js (CommonJS) into an ES module test.
// package.json says "type": "module", so we evaluate the source with a local `module`.

import { readFileSync } from "node:fs";

export const loadReference = () => {
  const source = readFileSync(new URL("../../reference/cg.js", import.meta.url), "utf8");
  const module = { exports: {} };
  new Function("module", "exports", source)(module, module.exports);
  return module.exports;
};
