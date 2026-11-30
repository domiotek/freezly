/**
 * D1 queries for boxes. Logic lives in boxes.ts; keep these thin.
 * Boxes are never deleted: retiring sets `retired_at`.
 */
import { and, eq, isNotNull, isNull, max, ne } from "drizzle-orm";

import { getDb } from "~/db/client.server";
import { type Box, batches, boxes, dishes } from "~/db/schema";

import { BOX_SIZES, type BoxSize, nextBoxIds, parseBoxId } from "./boxes";
import { daysBetween } from "./dates";
import { compareBoxIds } from "./dishes";
import { type Expiry, type UseByStatus, expiry } from "./use-by";

export type SizeCount = { size: BoxSize; total: number; empty: number };

export type BoxListRow = {
  id: string;
  size: BoxSize;
  number: number;
  retired: boolean;
  /** Set for full boxes. */
  dishName: string | null;
  status: UseByStatus | null;
};

/** Every box (retired included) with its dish and status, plus per-size counts of boxes in use. */
export async function listBoxes(today: string): Promise<{ boxes: BoxListRow[]; counts: SizeCount[] }> {
  const rows = await getDb()
    .select({
      id: boxes.id,
      size: boxes.size,
      number: boxes.number,
      retiredAt: boxes.retiredAt,
      frozenOn: batches.frozenOn,
      dishName: dishes.name,
      shelfLifeDays: dishes.shelfLifeDays,
    })
    .from(boxes)
    .leftJoin(batches, eq(boxes.batchId, batches.id))
    .leftJoin(dishes, eq(batches.dishId, dishes.id));
  const list = rows.map((r) => ({
    id: r.id,
    size: r.size,
    number: r.number,
    retired: r.retiredAt !== null,
    dishName: r.dishName,
    status: r.frozenOn ? expiry(r.frozenOn, r.shelfLifeDays, today).status : null,
  }));
  const live = list.filter((b) => !b.retired);
  const counts = BOX_SIZES.map((size) => {
    const ofSize = live.filter((b) => b.size === size);
    return { size, total: ofSize.length, empty: ofSize.filter((b) => b.dishName === null).length };
  });
  return { boxes: list, counts };
}

export type FullBox = {
  dish: { id: number; name: string };
  batch: { id: number; frozenOn: string; notes: string; ageDays: number };
  expiry: Expiry;
  /** The batch's other boxes still in the freezer. */
  siblings: string[];
};

/** A box with its meal when full; null when the ID is malformed or unknown. */
export async function getBoxDetail(rawId: string, today: string): Promise<(Box & { full: FullBox | null }) | null> {
  const box = await getBox(rawId);
  if (!box) return null;
  if (box.batchId === null) return { ...box, full: null };
  const db = getDb();
  // Not db.batch: D1 batch results are keyed by column name, so joined
  // columns with the same name (id, notes) would overwrite each other.
  const [[meal], siblingRows] = await Promise.all([
    db
      .select({
        batchId: batches.id,
        frozenOn: batches.frozenOn,
        notes: batches.notes,
        dishId: dishes.id,
        dishName: dishes.name,
        shelfLifeDays: dishes.shelfLifeDays,
      })
      .from(batches)
      .innerJoin(dishes, eq(batches.dishId, dishes.id))
      .where(eq(batches.id, box.batchId)),
    db
      .select({ id: boxes.id })
      .from(boxes)
      .where(and(eq(boxes.batchId, box.batchId), ne(boxes.id, box.id))),
  ]);
  if (!meal) return { ...box, full: null };
  return {
    ...box,
    full: {
      dish: { id: meal.dishId, name: meal.dishName },
      batch: { id: meal.batchId, frozenOn: meal.frozenOn, notes: meal.notes, ageDays: daysBetween(meal.frozenOn, today) },
      expiry: expiry(meal.frozenOn, meal.shelfLifeDays, today),
      siblings: siblingRows.sort(compareBoxIds).map((s) => s.id),
    },
  };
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

/** Retires an empty box in use; returns false (and changes nothing) when it is full or already retired. */
export async function retireBox(id: string, now = new Date()): Promise<boolean> {
  const result = await getDb()
    .update(boxes)
    .set({ retiredAt: now })
    .where(and(eq(boxes.id, id), isNull(boxes.retiredAt), isNull(boxes.batchId)));
  return result.meta.changes > 0;
}

/** Makes a retired box empty and usable again. */
export async function restoreBox(id: string): Promise<void> {
  await getDb()
    .update(boxes)
    .set({ retiredAt: null })
    .where(and(eq(boxes.id, id), isNotNull(boxes.retiredAt)));
}
