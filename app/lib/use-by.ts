/**
 * "Use by" = freeze date + the dish's current shelf life. Computed on read,
 * never stored, so editing a dish's shelf life moves every batch of it.
 */
import { addDays, daysBetween } from "./dates";

/** Shelf-life choices from the mockups; one month counts as 30 days, twelve as 365. */
export const SHELF_LIFE_OPTIONS: { days: number | null; label: string }[] = [
  { days: 30, label: "1 miesiąc" },
  { days: 60, label: "2 miesiące" },
  { days: 90, label: "3 miesiące" },
  { days: 120, label: "4 miesiące" },
  { days: 180, label: "6 miesięcy" },
  { days: 365, label: "12 miesięcy" },
  { days: null, label: "bez terminu" },
];

export function isShelfLife(days: number | null): boolean {
  return SHELF_LIFE_OPTIONS.some((o) => o.days === days);
}

export function shelfLifeLabel(days: number | null): string {
  return SHELF_LIFE_OPTIONS.find((o) => o.days === days)?.label ?? `${days} dni`;
}

/** Days left at which a batch counts as "soon". */
export const SOON_DAYS = 14;

export type UseByStatus = "ok" | "soon" | "expired" | "none";

export type Expiry = {
  useBy: string | null;
  /** Days from today to the use-by date; negative once passed. */
  daysLeft: number | null;
  status: UseByStatus;
  /** Share of the shelf life used, 0–100, for the progress bar. */
  percentUsed: number;
};

export function expiry(frozenOn: string, shelfLifeDays: number | null, today: string): Expiry {
  if (!shelfLifeDays) return { useBy: null, daysLeft: null, status: "none", percentUsed: 0 };
  const useBy = addDays(frozenOn, shelfLifeDays);
  const daysLeft = daysBetween(today, useBy);
  const status: UseByStatus = daysLeft < 0 ? "expired" : daysLeft <= SOON_DAYS ? "soon" : "ok";
  const used = (daysBetween(frozenOn, today) / shelfLifeDays) * 100;
  return { useBy, daysLeft, status, percentUsed: Math.round(Math.min(100, Math.max(0, used))) };
}

/** Earliest "use by" first, batches without a date last; ties by older freeze date. */
export function sortByUseBy<T extends { useBy: string | null; frozenOn: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.useBy !== b.useBy) {
      if (a.useBy === null) return 1;
      if (b.useBy === null) return -1;
      return a.useBy < b.useBy ? -1 : 1;
    }
    return a.frozenOn < b.frozenOn ? -1 : a.frozenOn > b.frozenOn ? 1 : 0;
  });
}
