/**
 * What is in the freezer: filling boxes as one batch, taking a box out, and
 * the overview. Every write is one D1 batch (a transaction) whose statements
 * are guarded, so a stale request changes nothing instead of half-applying.
 */
import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { getDb } from "~/db/client.server";
import { batches, boxes, dishes, takeouts } from "~/db/schema";

import { compareBoxIds, DUPLICATE_NAME_MESSAGE, type FillErrors, type FillInput } from "./dishes";
import { activeNameTaken, isConstraintError, nextRowId } from "./dishes.server";
import { daysBetween } from "./dates";
import { type Expiry, expiry, sortByUseBy } from "./use-by";

/** The fill was refused; `errors` maps form fields to messages. */
export class FillRejectedError extends Error {
  constructor(public errors: FillErrors) {
    super("fill rejected");
  }
}

/**
 * Creates one batch (and the new dish, if any) and puts it into the boxes.
 * Rules needing data are checked first; IDs are computed up front so a single
 * batch can reference the new rows. Returns the dish name and boxes filled.
 */
export async function fillBoxes(fill: FillInput, now = new Date()): Promise<{ dishName: string; filled: number }> {
  const db = getDb();

  let dishId: number;
  let dishName: string;
  if ("id" in fill.dish) {
    const [dish] = await db.select().from(dishes).where(eq(dishes.id, fill.dish.id)).limit(1);
    if (!dish || dish.archivedAt) throw new FillRejectedError({ dish: "Wybierz danie z listy albo dodaj nowe." });
    dishId = dish.id;
    dishName = dish.name;
  } else {
    if (await activeNameTaken(fill.dish.new.nameKey)) throw new FillRejectedError({ name: DUPLICATE_NAME_MESSAGE });
    dishId = await nextRowId(dishes);
    dishName = fill.dish.new.name;
  }

  const found = await db
    .select({ id: boxes.id, batchId: boxes.batchId, retiredAt: boxes.retiredAt })
    .from(boxes)
    .where(inArray(boxes.id, fill.boxIds));
  for (const id of fill.boxIds) {
    const box = found.find((b) => b.id === id);
    if (!box) throw new FillRejectedError({ boxes: `Nie ma pudełka ${id}.` });
    if (box.retiredAt) throw new FillRejectedError({ boxes: `Pudełko ${id} jest wycofane.` });
    if (box.batchId !== null) throw new FillRejectedError({ boxes: `Pudełko ${id} jest już pełne.` });
  }

  const batchId = await nextRowId(batches);
  const fillBoxesStatement = db
    .update(boxes)
    .set({ batchId })
    .where(and(inArray(boxes.id, fill.boxIds), isNull(boxes.batchId), isNull(boxes.retiredAt)));
  const insertBatch = db.insert(batches).values({ id: batchId, dishId, frozenOn: fill.frozenOn, notes: fill.notes, createdAt: now });

  try {
    const results =
      "new" in fill.dish
        ? await db.batch([db.insert(dishes).values({ id: dishId, ...fill.dish.new, createdAt: now }), insertBatch, fillBoxesStatement])
        : await db.batch([insertBatch, fillBoxesStatement]);
    const filled = results.at(-1) as { meta: { changes: number } };
    return { dishName, filled: filled.meta.changes };
  } catch (error) {
    if (isConstraintError(error)) {
      throw new FillRejectedError({ boxes: "Coś zmieniło się w międzyczasie. Spróbuj ponownie." });
    }
    throw error;
  }
}

/**
 * Undoes a mistaken fill: empties the box (or every box of its batch) without
 * recording a takeout. The batch row is deleted only when nothing references
 * it any more (no boxes, no takeouts): such a batch has no history. Returns the
 * emptied box IDs in box order; empty when the box was not full.
 */
export async function undoFill(boxId: string, wholeBatch: boolean): Promise<string[]> {
  const db = getDb();
  const [box] = await db.select({ batchId: boxes.batchId }).from(boxes).where(eq(boxes.id, boxId)).limit(1);
  const batchId = box?.batchId;
  if (batchId == null) return [];

  // Both statements re-check the batch read above, so a stale request changes nothing.
  const [emptied] = await db.batch([
    db
      .update(boxes)
      .set({ batchId: null })
      .where(wholeBatch ? eq(boxes.batchId, batchId) : and(eq(boxes.batchId, batchId), eq(boxes.id, boxId)))
      .returning({ id: boxes.id }),
    db
      .delete(batches)
      .where(
        and(
          eq(batches.id, batchId),
          sql`NOT EXISTS (SELECT 1 FROM boxes WHERE boxes.batch_id = ${batchId})`,
          sql`NOT EXISTS (SELECT 1 FROM takeouts WHERE takeouts.batch_id = ${batchId})`,
        ),
      ),
  ]);
  return emptied.sort(compareBoxIds).map((b) => b.id);
}

/**
 * Empties a full box and records the takeout with today's date. Both
 * statements require the box to be full, so a repeated or stale request
 * records nothing. Returns false when the box was not full.
 */
export async function takeOut(boxId: string, today: string, now = new Date()): Promise<boolean> {
  const db = getDb();
  const [, emptied] = await db.batch([
    // Columns in table order: id (NULL = next rowid), box_id, batch_id, taken_on, created_at.
    // (db.run() is not batchable on D1, so this goes through insert().select().)
    db.insert(takeouts).select(
      sql`SELECT NULL, id, batch_id, ${today}, ${now.getTime()} FROM boxes
        WHERE id = ${boxId} AND batch_id IS NOT NULL AND retired_at IS NULL`,
    ),
    db
      .update(boxes)
      .set({ batchId: null })
      .where(and(eq(boxes.id, boxId), isNotNull(boxes.batchId), isNull(boxes.retiredAt))),
  ]);
  return (emptied as { meta: { changes: number } }).meta.changes > 0;
}

export type FreezerBatch = {
  id: number;
  dish: { id: number; name: string };
  frozenOn: string;
  ageDays: number;
  notes: string;
  expiry: Expiry;
  useBy: string | null;
  boxIds: string[];
};

export type FreezerOverview = { full: number; empty: number; expired: number; batches: FreezerBatch[] };

/** Batches still in the freezer, earliest "use by" first, plus box counts. */
export async function freezerOverview(today: string): Promise<FreezerOverview> {
  const rows = await getDb()
    .select({
      boxId: boxes.id,
      batchId: boxes.batchId,
      frozenOn: batches.frozenOn,
      notes: batches.notes,
      dishId: dishes.id,
      dishName: dishes.name,
      shelfLifeDays: dishes.shelfLifeDays,
    })
    .from(boxes)
    .leftJoin(batches, eq(boxes.batchId, batches.id))
    .leftJoin(dishes, eq(batches.dishId, dishes.id))
    .where(isNull(boxes.retiredAt));

  const byBatch = new Map<number, FreezerBatch>();
  let empty = 0;
  for (const r of rows) {
    if (r.batchId === null || r.frozenOn === null || r.dishId === null || r.dishName === null) {
      empty++;
      continue;
    }
    let batch = byBatch.get(r.batchId);
    if (!batch) {
      const e = expiry(r.frozenOn, r.shelfLifeDays, today);
      batch = {
        id: r.batchId,
        dish: { id: r.dishId, name: r.dishName },
        frozenOn: r.frozenOn,
        ageDays: daysBetween(r.frozenOn, today),
        notes: r.notes ?? "",
        expiry: e,
        useBy: e.useBy,
        boxIds: [],
      };
      byBatch.set(r.batchId, batch);
    }
    batch.boxIds.push(r.boxId);
  }

  const list = sortByUseBy([...byBatch.values()]);
  for (const b of list) b.boxIds = b.boxIds.map((id) => ({ id })).sort(compareBoxIds).map((x) => x.id);
  return {
    full: rows.length - empty,
    empty,
    expired: list.filter((b) => b.expiry.status === "expired").reduce((n, b) => n + b.boxIds.length, 0),
    batches: list,
  };
}
