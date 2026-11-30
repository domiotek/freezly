import { describe, expect, it } from "vitest";

import { addDays, daysBetween, daysLabel, formatLong, formatShort, isIsoDate, todayIn } from "./dates";
import { expiry, shelfLifeLabel, sortByUseBy } from "./use-by";

describe("todayIn (Europe/Warsaw)", () => {
  it("switches at Warsaw midnight in winter (UTC+1)", () => {
    expect(todayIn(new Date("2026-11-29T22:59:00Z"))).toBe("2026-11-29");
    expect(todayIn(new Date("2026-11-29T23:01:00Z"))).toBe("2026-11-30");
  });

  it("switches at Warsaw midnight in summer (UTC+2)", () => {
    expect(todayIn(new Date("2026-06-30T21:59:00Z"))).toBe("2026-06-30");
    expect(todayIn(new Date("2026-06-30T22:01:00Z"))).toBe("2026-07-01");
  });
});

describe("date arithmetic", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-09-01", 60)).toBe("2026-10-31");
  });

  it("handles leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(daysBetween("2028-01-01", "2029-01-01")).toBe(366);
  });

  it("is not shifted by DST changes", () => {
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
  });

  it("validates dates", () => {
    expect(isIsoDate("2026-11-30")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("30.11.2026")).toBe(false);
    expect(isIsoDate("")).toBe(false);
    expect(isIsoDate(null)).toBe(false);
  });
});

describe("formatting", () => {
  it("uses Polish month abbreviations", () => {
    expect(formatShort("2026-11-12")).toBe("12 lis");
    expect(formatShort("2026-10-05")).toBe("5 paź");
    expect(formatLong("2026-02-22")).toBe("22 lut 2026");
  });

  it("labels day counts", () => {
    expect(daysLabel(1)).toBe("1 dzień");
    expect(daysLabel(0)).toBe("0 dni");
    expect(daysLabel(18)).toBe("18 dni");
  });
});

describe("expiry", () => {
  const today = "2026-11-30";

  it("matches the spec statuses for a 90-day dish", () => {
    expect(expiry("2026-08-25", 90, today)).toMatchObject({ useBy: "2026-11-23", daysLeft: -7, status: "expired" });
    expect(expiry("2026-09-10", 90, today)).toMatchObject({ useBy: "2026-12-09", daysLeft: 9, status: "soon" });
    expect(expiry("2026-11-24", 90, today)).toMatchObject({ useBy: "2027-02-22", status: "ok" });
  });

  it("treats the use-by day itself and 14 days left as soon, 15 as ok", () => {
    expect(expiry("2026-09-01", 90, "2026-11-30").status).toBe("soon"); // 0 days left
    expect(expiry("2026-09-01", 90, "2026-12-01").status).toBe("expired"); // -1
    expect(expiry("2026-09-15", 90, "2026-11-30")).toMatchObject({ daysLeft: 14, status: "soon" });
    expect(expiry("2026-09-16", 90, "2026-11-30")).toMatchObject({ daysLeft: 15, status: "ok" });
  });

  it("has no date without a shelf life", () => {
    expect(expiry("2020-01-01", null, today)).toEqual({ useBy: null, daysLeft: null, status: "none", percentUsed: 0 });
  });

  it("clamps the share used", () => {
    expect(expiry("2026-11-30", 90, today).percentUsed).toBe(0);
    expect(expiry("2026-10-01", 120, today).percentUsed).toBe(50);
    expect(expiry("2025-01-01", 30, today).percentUsed).toBe(100);
  });

  it("labels shelf lives", () => {
    expect(shelfLifeLabel(90)).toBe("3 miesiące");
    expect(shelfLifeLabel(365)).toBe("12 miesięcy");
    expect(shelfLifeLabel(null)).toBe("bez terminu");
    expect(shelfLifeLabel(45)).toBe("45 dni");
  });
});

describe("sortByUseBy", () => {
  it("puts the earliest date first and undated batches last", () => {
    const rows = [
      { name: "zupa", useBy: null, frozenOn: "2026-11-24" },
      { name: "leczo", useBy: "2026-12-09", frozenOn: "2026-09-10" },
      { name: "bigos", useBy: "2026-11-06", frozenOn: "2026-05-10" },
      { name: "gulasz", useBy: "2026-12-09", frozenOn: "2026-09-01" },
    ];
    expect(sortByUseBy(rows).map((r) => r.name)).toEqual(["bigos", "gulasz", "leczo", "zupa"]);
  });
});
