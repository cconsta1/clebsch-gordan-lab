import { describe, it, expect } from "vitest";
import { decodeState, encodeState, updateSection, DEFAULT_STATE } from "../src/core/urlState.js";

describe("urlState", () => {
  it("decodes an empty query to the defaults", () => {
    expect(decodeState("")).toEqual({ ...DEFAULT_STATE });
  });

  it("encodes the defaults to an empty string", () => {
    expect(encodeState(decodeState(""))).toBe("");
  });

  it("writes only changed values, with readable slashes", () => {
    const state = updateSection({ ...decodeState(""), tab: "table" }, "table", { j1: "3/2", j2: "2" });
    expect(encodeState(state)).toBe("?tab=table&t.j1=3/2&t.j2=2");
  });

  it("round-trips every section", () => {
    let state = { ...decodeState(""), tab: "coupling" };
    state = updateSection(state, "calc", { j1: "5/2", m1: "-1/2", digits: "40", tex: "inline" });
    state = updateSection(state, "precision", { extra: "700, 1000" });
    state = updateSection(state, "coupling", { j: "9/2", l: "2" });
    state = updateSection(state, "w3j", { j1: "15", j2: "30", j3: "40", m1: "2", tex: "pq", cg: "1" });
    expect(decodeState(encodeState(state))).toEqual(state);
  });

  it("keeps the 3j calculator under its own w. keys", () => {
    const state = updateSection({ ...decodeState(""), calc: { ...DEFAULT_STATE.calc, mode: "3j" } }, "w3j", { j3: "2" });
    expect(encodeState(state)).toBe("?c.mode=3j&w.j3=2");
    expect(decodeState("?c.mode=nope&w.tex=bad").calc.mode).toBe("cg");
  });

  it("ignores unknown tabs, bad choices and overlong values", () => {
    const state = decodeState(`?tab=nope&c.tex=weird&t.view=j&c.j1=${"9".repeat(100)}`);
    expect(state.tab).toBe("calculator");
    expect(state.calc.tex).toBe("frac");
    expect(state.calc.j1).toBe("3/2");
    expect(state.table.view).toBe("j");
  });

  it("accepts %2F-encoded slashes", () => {
    expect(decodeState("?c.j1=7%2F2").calc.j1).toBe("7/2");
  });
});
