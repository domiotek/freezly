/**
 * Calendar dates as 'YYYY-MM-DD' strings in the owner's time zone. Pure and
 * shared by server and client. Arithmetic runs on UTC midnights, so no DST or
 * time-zone shift can move a date by a day.
 */

export const OWNER_TIME_ZONE = "Europe/Warsaw";

const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Today's calendar date in the given time zone. */
export function todayIn(now: Date = new Date(), timeZone: string = OWNER_TIME_ZONE): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function toUtcMs(iso: string): number {
  const m = ISO_DATE.exec(iso);
  if (!m) throw new Error(`Not a date: ${iso}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** True for a real calendar date in 'YYYY-MM-DD' form (rejects 2026-02-30). */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  return fromUtcMs(toUtcMs(value)) === value;
}

export function addDays(iso: string, days: number): string {
  return fromUtcMs(toUtcMs(iso) + days * DAY_MS);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS);
}

// Fixed names instead of Intl locale data, so output is identical everywhere.
const MONTHS_SHORT = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

/** "12 lis" */
export function formatShort(iso: string): string {
  const [, , m, d] = ISO_DATE.exec(iso) ?? [];
  return `${Number(d)} ${MONTHS_SHORT[Number(m) - 1]}`;
}

/** "12 lis 2026" */
export function formatLong(iso: string): string {
  return `${formatShort(iso)} ${iso.slice(0, 4)}`;
}

/** "1 dzień", "5 dni" */
export function daysLabel(n: number): string {
  return Math.abs(n) === 1 ? `${n} dzień` : `${n} dni`;
}
