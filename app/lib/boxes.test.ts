import { describe, expect, it } from "vitest";

import {
  groupBySize,
  highestNumber,
  nextBoxIds,
  parseBoxFilter,
  parseBoxId,
  pluralBoxes,
  rangeLabel,
  validateRegistration,
} from "./boxes";

describe("parseBoxId", () => {
  it("parses canonical IDs", () => {
    expect(parseBoxId("M6")).toEqual({ id: "M6", size: "M", number: 6 });
    expect(parseBoxId("L123")).toEqual({ id: "L123", size: "L", number: 123 });
  });

  it("is case-insensitive and trims", () => {
    expect(parseBoxId("m6")?.id).toBe("M6");
    expect(parseBoxId(" s10 ")?.id).toBe("S10");
  });

  it.each(["", "X9", "M", "6", "M0", "M06", "M-1", "M6a", "MM6", "M1234567", "M 6"])("rejects malformed %j", (raw) => {
    expect(parseBoxId(raw)).toBeNull();
  });
});

describe("nextBoxIds", () => {
  it("starts at 1 for the first box of a size", () => {
    expect(nextBoxIds("L", null, 2)).toEqual(["L1", "L2"]);
    expect(nextBoxIds("L", 0, 1)).toEqual(["L1"]);
  });

  it("continues after the highest number, ignoring gaps", () => {
    // M1–M8 exist, maybe with gaps below: only the maximum matters.
    expect(nextBoxIds("M", 8, 6)).toEqual(["M9", "M10", "M11", "M12", "M13", "M14"]);
  });

  it("does not reuse a retired box's number", () => {
    // S6 is retired but still the highest S number.
    expect(nextBoxIds("S", 6, 1)).toEqual(["S7"]);
  });
});

describe("rangeLabel", () => {
  it("labels ranges and single boxes", () => {
    expect(rangeLabel(["M9", "M10", "M11", "M12", "M13", "M14"])).toBe("M9–M14");
    expect(rangeLabel(["S7"])).toBe("S7");
    expect(rangeLabel([])).toBe("");
  });
});

describe("validateRegistration", () => {
  it("accepts sizes and counts within bounds", () => {
    expect(validateRegistration("M", "6")).toEqual({ ok: true, size: "M", count: 6 });
    expect(validateRegistration("S", "1")).toEqual({ ok: true, size: "S", count: 1 });
    expect(validateRegistration("L", "24")).toEqual({ ok: true, size: "L", count: 24 });
  });

  it.each(["0", "25", "-1", "2.5", "abc", "", null])("rejects count %j", (count) => {
    const result = validateRegistration("M", count);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.count).toBeDefined();
  });

  it.each(["X", "m", "", null])("rejects size %j", (size) => {
    const result = validateRegistration(size, "3");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.size).toBeDefined();
      expect(result.errors.count).toBeUndefined();
    }
  });
});

describe("pluralBoxes", () => {
  it.each([
    [1, "pudełko"],
    [2, "pudełka"],
    [4, "pudełka"],
    [5, "pudełek"],
    [12, "pudełek"],
    [14, "pudełek"],
    [22, "pudełka"],
    [24, "pudełka"],
  ])("%i → %s", (n, word) => {
    expect(pluralBoxes(n)).toBe(word);
  });
});

describe("parseBoxFilter", () => {
  it("falls back to all", () => {
    expect(parseBoxFilter("empty")).toBe("empty");
    expect(parseBoxFilter("full")).toBe("full");
    expect(parseBoxFilter(null)).toBe("all");
    expect(parseBoxFilter("bogus")).toBe("all");
  });
});

describe("groupBySize", () => {
  it("orders sizes S, M, L and numbers numerically", () => {
    const boxes = [
      { size: "M" as const, number: 10 },
      { size: "L" as const, number: 1 },
      { size: "M" as const, number: 2 },
      { size: "M" as const, number: 9 },
      { size: "S" as const, number: 1 },
    ];
    expect(groupBySize(boxes).map((g) => [g.size, g.boxes.map((b) => b.number)])).toEqual([
      ["S", [1]],
      ["M", [2, 9, 10]],
      ["L", [1]],
    ]);
  });

  it("leaves out sizes without boxes", () => {
    expect(groupBySize([{ size: "L" as const, number: 1 }]).map((g) => g.size)).toEqual(["L"]);
  });
});

describe("highestNumber", () => {
  it("counts retired boxes and ignores other sizes", () => {
    const boxes = [
      { size: "S" as const, number: 5, retiredAt: null },
      { size: "S" as const, number: 6, retiredAt: new Date() },
      { size: "M" as const, number: 40, retiredAt: null },
    ];
    expect(highestNumber(boxes, "S")).toBe(6);
    expect(highestNumber(boxes, "L")).toBe(0);
  });
});
