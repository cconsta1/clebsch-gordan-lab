import { describe, it, expect } from "vitest";
import { parseSpinField, parseFields, parseIntegerField, parseIntegerList } from "../src/core/parse.js";

describe("parseSpinField", () => {
  it("accepts integers, halves and .5 decimals", () => {
    expect(parseSpinField("3/2")).toEqual({ ok: true, t: 3 });
    expect(parseSpinField("-1/2")).toEqual({ ok: true, t: -1 });
    expect(parseSpinField(" 2 ")).toEqual({ ok: true, t: 4 });
    expect(parseSpinField("1.5")).toEqual({ ok: true, t: 3 });
    expect(parseSpinField("+4/1")).toEqual({ ok: true, t: 8 });
  });

  it("rejects the inputs parseSpin silently accepts", () => {
    for (const s of ["", "   ", "1/2/3", "1e1", "abc", "3/4", "1.25", ".5", "--1"])
      expect(parseSpinField(s).ok, s).toBe(false);
    expect(parseSpinField("").error).toBe("Required");
  });

  it("enforces non-negative j and the size cap", () => {
    expect(parseSpinField("-1", { nonNegative: true }).error).toMatch(/≥ 0/);
    expect(parseSpinField("5000", { maxJ: 5000 }).ok).toBe(true);
    expect(parseSpinField("10001/2", { maxJ: 5000 }).error).toMatch(/Too large/);
  });
});

describe("parseFields", () => {
  it("collects values and errors by field name", () => {
    const specs = { j1: { nonNegative: true }, m1: {} };
    expect(parseFields({ j1: "1/2", m1: "-1/2" }, specs)).toEqual({ ok: true, values: { j1: 1, m1: -1 }, errors: {} });
    const bad = parseFields({ j1: "x", m1: "1/2" }, specs);
    expect(bad.ok).toBe(false);
    expect(Object.keys(bad.errors)).toEqual(["j1"]);
  });
});

describe("parseIntegerField / parseIntegerList", () => {
  it("parses digits in range", () => {
    expect(parseIntegerField("20", 1, 100)).toEqual({ ok: true, value: 20 });
    expect(parseIntegerField("0", 1, 100).ok).toBe(false);
    expect(parseIntegerField("2.5", 1, 100).ok).toBe(false);
  });

  it("parses a j list with commas or spaces", () => {
    expect(parseIntegerList("600, 800 1000", 2000)).toEqual({ ok: true, values: [600, 800, 1000] });
    expect(parseIntegerList("", 2000)).toEqual({ ok: true, values: [] });
    expect(parseIntegerList("5, 3000", 2000).ok).toBe(false);
    expect(parseIntegerList("5, 1/2", 2000).ok).toBe(false);
  });
});
