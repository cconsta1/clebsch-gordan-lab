import { describe, it, expect } from "vitest";
import {
  buildTable, countCells, flattenTable, groupByJ, tableToCsv, tableToLatex, allowedJs, stateExpansionLatex,
} from "../src/core/table.js";
import { formatExact } from "../src/core/format.js";

// j1 = 1, j2 = 1/2 (doubled: 2, 1)
const table = buildTable(2, 1);

describe("buildTable", () => {
  it("has one block per M, from M = j1 + j2 down", () => {
    expect(table.blocks.map((b) => b.tM)).toEqual([3, 1, -1, -3]);
    expect(allowedJs(2, 1)).toEqual([3, 1]);
  });

  it("matches the textbook 1 x 1/2 block for M = 1/2", () => {
    const block = table.blocks[1];
    expect(block.Js).toEqual([3, 1]);
    expect(block.rows.map((r) => [r.tm1, r.tm2])).toEqual([[2, -1], [0, 1]]);
    expect(block.rows.map((r) => r.values.map((v) => formatExact(v)))).toEqual([
      ["√(1/3)", "√(2/3)"],
      ["√(2/3)", "-√(1/3)"],
    ]);
  });

  it("counts every coefficient once", () => {
    // blocks: 1x1, 2x2, 2x2, 1x1
    expect(countCells(table)).toBe(10);
    expect(flattenTable(table)).toHaveLength(10);
  });

  it("reports progress once per block", () => {
    const calls = [];
    buildTable(1, 1, (done, total) => calls.push([done, total]));
    expect(calls).toEqual([[1, 3], [2, 3], [3, 3]]);
  });
});

describe("groupByJ", () => {
  it("lists each |J M> with its nonzero terms", () => {
    const byJ = groupByJ(table);
    expect(byJ.map((g) => g.tJ)).toEqual([3, 1]);
    expect(byJ[0].states.map((s) => s.tM)).toEqual([3, 1, -1, -3]);
    expect(byJ[1].states.map((s) => s.tM)).toEqual([1, -1]);
    expect(byJ[0].states[0].terms).toHaveLength(1);
  });

  it("drops zero terms", () => {
    const byJ = groupByJ(buildTable(2, 2)); // 1 x 1 has <1 0 1 0 | 1 0> = 0
    const j1m0 = byJ.find((g) => g.tJ === 2).states.find((s) => s.tM === 0);
    expect(j1m0.terms.map((t) => [t.tm1, t.tm2])).toEqual([[2, -2], [-2, 2]]);
  });
});

describe("stateExpansionLatex", () => {
  it("writes |J M> as a sum of product kets", () => {
    const state = groupByJ(table)[1].states[0]; // J = 1/2, M = 1/2
    expect(stateExpansionLatex(1, 1, state.terms, "inline")).toBe(
      "|\\tfrac{1}{2},\\,\\tfrac{1}{2}\\rangle = \\sqrt{2/3}\\,|1\\rangle|{-\\tfrac{1}{2}}\\rangle - \\sqrt{1/3}\\,|0\\rangle|\\tfrac{1}{2}\\rangle");
  });

  it("omits a coefficient of 1", () => {
    const top = groupByJ(table)[0].states[0]; // J = M = 3/2
    expect(stateExpansionLatex(3, 3, top.terms)).toBe("|\\tfrac{3}{2},\\,\\tfrac{3}{2}\\rangle = |1\\rangle|\\tfrac{1}{2}\\rangle");
  });
});

describe("exports", () => {
  it("CSV has a header and one line per coefficient", () => {
    const lines = tableToCsv(table, 10).trim().split("\n");
    expect(lines[0]).toBe("j1,m1,j2,m2,J,M,sign,p,q,exact,decimal");
    expect(lines).toHaveLength(11);
    expect(lines).toContain('1,0,1/2,1/2,1/2,1/2,-1,1,3,"-√(1/3)",-0.5773502691');
  });

  it("LaTeX has one tabular per M block", () => {
    const tex = tableToLatex(table, "frac");
    expect(tex.match(/\\begin\{tabular\}/g)).toHaveLength(4);
    expect(tex).toContain("$0$ & $\\tfrac{1}{2}$ & $\\sqrt{\\frac{2}{3}}$ & $-\\sqrt{\\frac{1}{3}}$ \\\\");
  });
});
