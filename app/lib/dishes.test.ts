import { describe, expect, it } from "vitest";

import { compareBoxIds, dishHistory, dishNameKey, parseShelfLife, validateDish, validateFill } from "./dishes";

const today = "2026-11-30";

describe("dishNameKey", () => {
  it("ignores case, surrounding and repeated spaces, Polish letters included", () => {
    expect(dishNameKey(" gulasz   wołowy ")).toBe(dishNameKey("Gulasz Wołowy"));
    expect(dishNameKey("ŁAZANKI")).toBe("łazanki");
  });
});

describe("parseShelfLife", () => {
  it("accepts offered values and none", () => {
    expect(parseShelfLife("90")).toBe(90);
    expect(parseShelfLife("365")).toBe(365);
    expect(parseShelfLife("none")).toBeNull();
    expect(parseShelfLife("")).toBeNull();
  });

  it.each(["45", "-30", "abc", "90.5", undefined])("rejects %j", (v) => {
    expect(parseShelfLife(v)).toBeUndefined();
  });
});

describe("validateDish", () => {
  it("cleans a valid dish", () => {
    expect(validateDish({ name: "  Gulasz  wołowy ", shelfLife: "90", notes: " Z papryką " })).toEqual({
      ok: true,
      dish: { name: "Gulasz wołowy", nameKey: "gulasz wołowy", shelfLifeDays: 90, notes: "Z papryką" },
    });
  });

  it("rejects an empty or too long name and an unknown shelf life", () => {
    const empty = validateDish({ name: "   ", shelfLife: "90" });
    expect(empty.ok || empty.errors.name).toBe("Podaj nazwę dania.");
    const long = validateDish({ name: "x".repeat(81), shelfLife: "90" });
    expect(long.ok).toBe(false);
    const shelf = validateDish({ name: "Leczo", shelfLife: "45" });
    expect(shelf.ok || shelf.errors.shelfLife).toBeTruthy();
    expect(shelf.ok).toBe(false);
  });
});

describe("validateFill", () => {
  const base = { dish: "3", frozenOn: today, boxIds: ["M2", "m5", "L2"] };

  it("accepts an existing dish and normalizes box IDs", () => {
    expect(validateFill(base, today)).toEqual({
      ok: true,
      fill: { dish: { id: 3 }, frozenOn: today, notes: "", boxIds: ["M2", "M5", "L2"] },
    });
  });

  it("accepts a new dish and drops duplicate boxes", () => {
    const r = validateFill({ dish: "new", newName: "Kotlety z indyka", newShelfLife: "60", frozenOn: "2026-11-01", boxIds: ["S3", "s3"] }, today);
    expect(r).toEqual({
      ok: true,
      fill: {
        dish: { new: { name: "Kotlety z indyka", nameKey: "kotlety z indyka", shelfLifeDays: 60, notes: "" } },
        frozenOn: "2026-11-01",
        notes: "",
        boxIds: ["S3"],
      },
    });
  });

  it.each([
    ["no box", { ...base, boxIds: [] }, "boxes"],
    ["malformed box", { ...base, boxIds: ["M2", "X9"] }, "boxes"],
    ["no dish", { ...base, dish: "" }, "dish"],
    ["bad dish id", { ...base, dish: "abc" }, "dish"],
    ["future date", { ...base, frozenOn: "2026-12-01" }, "frozenOn"],
    ["invalid date", { ...base, frozenOn: "2026-02-30" }, "frozenOn"],
    ["ancient date", { ...base, frozenOn: "1999-12-31" }, "frozenOn"],
    ["new dish without name", { ...base, dish: "new", newName: " ", newShelfLife: "90" }, "name"],
    ["new dish with bad shelf life", { ...base, dish: "new", newName: "Leczo", newShelfLife: "7" }, "shelfLife"],
  ])("rejects %s", (_, input, field) => {
    const r = validateFill(input, today);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toContain(field);
  });
});

describe("compareBoxIds", () => {
  it("orders by size, then number", () => {
    const ids = ["M10", "L1", "M2", "S5", "M9"].map((id) => ({ id }));
    expect(ids.sort(compareBoxIds).map((b) => b.id)).toEqual(["S5", "M2", "M9", "M10", "L1"]);
  });
});

describe("dishHistory", () => {
  // "Dish with history": 2 Sep batch in 4 boxes, all eaten; 12 Nov batch in 3 boxes, 1 eaten.
  const input = {
    shelfLifeDays: 90,
    today,
    batches: [
      { id: 1, frozenOn: "2026-09-02", notes: "" },
      { id: 2, frozenOn: "2026-11-12", notes: "Wyszedł trochę za słony." },
    ],
    boxes: [
      { id: "M5", batchId: 2 },
      { id: "M10", batchId: 2 },
    ],
    takeouts: [
      { id: 1, boxId: "M2", batchId: 1, takenOn: "2026-09-20" },
      { id: 2, boxId: "M5", batchId: 1, takenOn: "2026-10-04" },
      { id: 3, boxId: "L2", batchId: 1, takenOn: "2026-10-19" },
      { id: 4, boxId: "S3", batchId: 1, takenOn: "2026-11-02" },
      { id: 5, boxId: "M7", batchId: 2, takenOn: "2026-11-25" },
    ],
  };

  it("counts boxes in the freezer and taken out", () => {
    const h = dishHistory(input);
    expect(h.inFreezer).toBe(2);
    expect(h.takenOut).toBe(5);
    // (18 + 32 + 47 + 61 + 13) / 5 = 34.2
    expect(h.avgDaysFrozen).toBe(34);
  });

  it("lists batches newest first with remaining boxes, and marks eaten batches", () => {
    const [nov, sep] = dishHistory(input).batches;
    expect(nov).toMatchObject({ id: 2, boxCount: 3, eaten: 1, boxIds: ["M5", "M10"], notes: "Wyszedł trochę za słony." });
    expect(nov.expiry?.useBy).toBe("2027-02-10");
    expect(sep).toMatchObject({ id: 1, boxCount: 4, eaten: 4, boxIds: [], expiry: null });
  });

  it("lists takeouts newest first with days frozen", () => {
    const t = dishHistory(input).takeouts;
    expect(t.map((x) => x.boxId)).toEqual(["M7", "S3", "L2", "M5", "M2"]);
    expect(t[0].daysFrozen).toBe(13);
  });

  it("handles a dish that was never frozen", () => {
    expect(dishHistory({ ...input, batches: [], boxes: [], takeouts: [] })).toEqual({
      inFreezer: 0,
      takenOut: 0,
      avgDaysFrozen: null,
      batches: [],
      takeouts: [],
    });
  });
});
