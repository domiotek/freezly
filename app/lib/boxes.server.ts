/**
 * D1 queries for boxes. Logic lives in boxes.ts; keep these thin.
 * Boxes are never deleted: retiring sets `retired_at`.
 */
import { and, eq, isNotNull, isNull, max } from "drizzle-orm";

import { getDb } from "~/db/client.server";
import { type Box, boxes } from "~/db/schema";

import { BOX_SIZES, type BoxSize, nextBoxIds, parseBoxId } from "./boxes";

export type SizeCount = { size: BoxSize; total: number; empty: number };

/** Every box (retired included) plus per-size counts of boxes in use. */
export async function listBoxes(): Promise<{ boxes: Box[]; counts: SizeCount[] }> {
  const rows = await getDb().select().from(boxes);
  const live = rows.filter((b) => !b.retiredAt);
  const counts = BOX_SIZES.map((size) => {
    const ofSize = live.filter((b) => b.size === size);
    // Every live box is empty until dishes-and-batches adds batch_id.
    return { size, total: ofSize.length, empty: ofSize.length };
  });
  return { boxes: rows, counts };
}

/** Looks a box up by a raw (possibly lower-case) ID; null when malformed or unknown. */
export async function getBox(rawId: string): Promise<Box | null> {
  const parsed = parseBoxId(rawId);
  if (!parsed) return null;
  const [row] = await getDb().select().from(boxes).where(eq(boxes.id, parsed.id)).limit(1);
  return row ?? null;
}

export class RegistrationConflictError extends Error {}

/**
 * Creates `count` empty boxes with the next IDs for the size. The highest
 * number includes retired boxes, so IDs are never reused. Inserts run in one
 * D1 batch (a transaction); a concurrent registration of the same size fails
 * on UNIQUE(size, number) and surfaces as RegistrationConflictError.
 */
export async function registerBoxes(size: BoxSize, count: number, now = new Date()): Promise<string[]> {
  const db = getDb();
  const [{ highest }] = await db.select({ highest: max(boxes.number) }).from(boxes).where(eq(boxes.size, size));
  const ids = nextBoxIds(size, highest, count);
  const start = (highest ?? 0) + 1;
  // One statement per row: D1 caps bound parameters per query at 100.
  const inserts = ids.map((id, i) => db.insert(boxes).values({ id, size, number: start + i, createdAt: now }));
  try {
    await db.batch(inserts as [(typeof inserts)[number], ...typeof inserts]);
  } catch (error) {
    if (String(error).includes("UNIQUE")) throw new RegistrationConflictError();
    throw error;
  }
  return ids;
}

/** Retires a box in use; a no-op when it is already retired. */
export async function retireBox(id: string, now = new Date()): Promise<void> {
  // dishes-and-batches adds the guard that only empty boxes can be retired.
  await getDb().update(boxes).set({ retiredAt: now }).where(and(eq(boxes.id, id), isNull(boxes.retiredAt)));
}

/** Makes a retired box empty and usable again. */
export async function restoreBox(id: string): Promise<void> {
  await getDb()
    .update(boxes)
    .set({ retiredAt: null })
    .where(and(eq(boxes.id, id), isNotNull(boxes.retiredAt)));
}
