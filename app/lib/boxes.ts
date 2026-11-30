/**
 * Pure box-ID and registration logic, shared by server and client (live ID
 * preview). No database access here; see boxes.server.ts.
 */

export const BOX_SIZES = ["S", "M", "L"] as const;
export type BoxSize = (typeof BOX_SIZES)[number];

export const SIZE_NAMES: Record<BoxSize, string> = { S: "małe", M: "średnie", L: "duże" };

export const MIN_REGISTER_COUNT = 1;
/** One A4 label sheet. */
export const MAX_REGISTER_COUNT = 24;

export const BOX_FILTERS = ["all", "empty", "full"] as const;
export type BoxFilter = (typeof BOX_FILTERS)[number];

export function isBoxSize(value: unknown): value is BoxSize {
  return typeof value === "string" && (BOX_SIZES as readonly string[]).includes(value);
}

export function formatBoxId(size: BoxSize, number: number): string {
  return `${size}${number}`;
}

/**
 * Parses a scanned or typed ID case-insensitively ("m6" -> M6). Returns null
 * for anything that is not a size letter followed by a number from 1 without
 * leading zeros, so "M0", "M06" and "X9" never match a box.
 */
export function parseBoxId(raw: string): { id: string; size: BoxSize; number: number } | null {
  const match = /^([SML])([1-9]\d{0,5})$/.exec(raw.trim().toUpperCase());
  if (!match) return null;
  const size = match[1] as BoxSize;
  const number = Number(match[2]);
  return { id: formatBoxId(size, number), size, number };
}

/**
 * IDs for `count` new boxes after the highest number ever used for the size.
 * `highestNumber` must include retired boxes, so IDs are never reused; pass 0
 * (or null) when the size has no boxes yet.
 */
export function nextBoxIds(size: BoxSize, highestNumber: number | null, count: number): string[] {
  const start = (highestNumber ?? 0) + 1;
  return Array.from({ length: count }, (_, i) => formatBoxId(size, start + i));
}

/** "M9–M14" for a range, "M9" for a single box. */
export function rangeLabel(ids: string[]): string {
  if (ids.length === 0) return "";
  return ids.length === 1 ? ids[0] : `${ids[0]}–${ids[ids.length - 1]}`;
}

/** Polish plural for a box count: 1 pudełko, 2–4 pudełka, 5+ pudełek (but 22 pudełka, 12 pudełek). */
export function pluralBoxes(n: number): string {
  return plural(n, "pudełko", "pudełka", "pudełek");
}

/** Polish count noun: 1 → one, 2–4 (but not 12–14), 22–24… → few, everything else → many. */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const last = n % 10;
  const lastTwo = n % 100;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}

export type RegistrationErrors = { size?: string; count?: string };

/** Validates the raw form values of the registration sheet. */
export function validateRegistration(
  size: unknown,
  count: unknown,
): { ok: true; size: BoxSize; count: number } | { ok: false; errors: RegistrationErrors } {
  const errors: RegistrationErrors = {};
  if (!isBoxSize(size)) errors.size = "Wybierz rozmiar: S, M albo L.";
  const n = typeof count === "string" && /^\d+$/.test(count.trim()) ? Number(count) : NaN;
  if (!Number.isInteger(n) || n < MIN_REGISTER_COUNT || n > MAX_REGISTER_COUNT) {
    errors.count = `Podaj liczbę od ${MIN_REGISTER_COUNT} do ${MAX_REGISTER_COUNT}.`;
  }
  if (errors.size || errors.count) return { ok: false, errors };
  return { ok: true, size: size as BoxSize, count: n };
}

export function parseBoxFilter(value: string | null): BoxFilter {
  return (BOX_FILTERS as readonly string[]).includes(value ?? "") ? (value as BoxFilter) : "all";
}

/** Groups boxes by size in S, M, L order, each sorted numerically (M2, M9, M10); sizes without boxes are left out. */
export function groupBySize<T extends { size: BoxSize; number: number }>(boxes: T[]): { size: BoxSize; boxes: T[] }[] {
  return BOX_SIZES.map((size) => ({
    size,
    boxes: boxes.filter((b) => b.size === size).sort((a, b) => a.number - b.number),
  })).filter((g) => g.boxes.length > 0);
}

/** Highest number ever used for a size, retired boxes included; 0 when there are none. */
export function highestNumber(boxes: { size: BoxSize; number: number }[], size: BoxSize): number {
  return boxes.reduce((max, b) => (b.size === size && b.number > max ? b.number : max), 0);
}
