import { describe, it, expect } from "vitest";
import { parseSpinField, normaliseSpin, parseFields, parseIntegerField, parseIntegerList } from "../src/core/parse.js";

describe("parseSpinField", () => {
  it("accepts integers, halves and .5 decimals", () => {
    expect(parseSpinField("3/2")).toEqual({ ok: true, t: 3 });
    expect(parseSpinField("-1/2")).toEqual({ ok: true, t: -1 });
    expect(parseSpinField(" 2 ")).toEqual({ ok: true, t: 4 });
    expect(parseSpinField("1.5")).toEqual({ ok: true, t: 3 });
    expect(parseSpinField("+4/1")).toEqual({ ok: true, t: 8 });
  });

  it("rejects the inputs parseSpin silently accepts", () => {
    for (const s of ["", "   ", "1/2/3", "1e1", "abc", "3/4", "1.25", "--1", "1/0", "½½"])
      expect(parseSpinField(s).ok, s).toBe(false);
    expect(parseSpinField("").error).toBe("Enter a value.");
  });

  it("accepts the ways people write halves", () => {
    const cases = { "−1/2": -1, "–3/2": -3, "½": 1, "-½": -1, "1½": 3, "−1½": -3, ".5": 1, "-.5": -1, "3 / 2": 3, "1.50": 3, "2.0": 4, "- 1/2": -1 };
    for (const [text, t] of Object.entries(cases)) expect(parseSpinField(text), text).toEqual({ ok: true, t });
    expect(normaliseSpin("−1½")).toBe("-3/2");
  });

  it("says what is wrong and what to write instead", () => {
    expect(parseSpinField("1/3").error).toBe("1/3 is not an integer or half-integer. The nearest are 0 and 1/2.");
    expect(parseSpinField("1.25").error).toMatch(/nearest are 1 and 3\/2/);
    expect(parseSpinField("6/4").error).toBe("Write 6/4 as 3/2.");
    expect(parseSpinField("abc").error).toMatch(/not a number/);
  });

  it("marks input that is still being typed", () => {
    for (const s of ["", "-", "3/", "1.", "."]) expect(parseSpinField(s).incomplete, s).toBe(true);
    expect(parseSpinField("abc").incomplete).toBeUndefined();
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
    expect(parseFields({ j1: "1/2", m1: "-1/2" }, specs)).toEqual({ ok: true, values: { j1: 1, m1: -1 }, errors: {}, incomplete: false });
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
