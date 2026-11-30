/**
 * D1 queries for dishes. Validation lives in dishes.ts; dishes are archived,
 * never deleted. Name uniqueness among active dishes is enforced by the
 * partial unique index on `name_key` and surfaces as DuplicateNameError.
 */
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { getDb } from "~/db/client.server";
import { batches, boxes, dishes, takeouts } from "~/db/schema";

import { type DishHistory, type DishInput, dishHistory } from "./dishes";

export class DuplicateNameError extends Error {}

/** D1 reports constraint failures only in the message text. */
export function isConstraintError(error: unknown, kind: "UNIQUE" | "PRIMARY KEY" | "any" = "any"): boolean {
  const text = String(error instanceof Error ? `${error.message} ${String(error.cause ?? "")}` : error);
  if (!text.includes("constraint failed")) return false;
  return kind === "any" || text.includes(kind);
}

export type DishListRow = {
  id: number;
  name: string;
  shelfLifeDays: number | null;
  archived: boolean;
  lastFrozenOn: string | null;
  inFreezer: number;
};

/** All dishes with their last freeze date and boxes in the freezer, alphabetical (pl). */
export async function listDishes(): Promise<DishListRow[]> {
  // Grouped queries merged in JS: drizzle leaves columns unqualified in a
  // single-table select, so correlated subqueries would compare the wrong ids.
  const db = getDb();
  const [rows, lastFrozen, frozenBoxes] = await Promise.all([
    db
      .select({ id: dishes.id, name: dishes.name, shelfLifeDays: dishes.shelfLifeDays, archivedAt: dishes.archivedAt })
      .from(dishes),
    db
      .select({ dishId: batches.dishId, last: sql<string>`MAX(${batches.frozenOn})` })
      .from(batches)
      .groupBy(batches.dishId),
    db
      .select({ dishId: batches.dishId, count: sql<number>`COUNT(*)` })
      .from(boxes)
      .innerJoin(batches, eq(boxes.batchId, batches.id))
      .groupBy(batches.dishId),
  ]);
  const last = new Map(lastFrozen.map((r) => [r.dishId, r.last]));
  const count = new Map(frozenBoxes.map((r) => [r.dishId, Number(r.count)]));
  return rows
    .map(({ archivedAt, ...r }) => ({
      ...r,
      archived: archivedAt !== null,
      lastFrozenOn: last.get(r.id) ?? null,
      inFreezer: count.get(r.id) ?? 0,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pl"));
}

export async function getDish(id: number) {
  const [row] = await getDb().select().from(dishes).where(eq(dishes.id, id)).limit(1);
  return row ?? null;
}

/** Next primary key, computed up front so one D1 batch can reference the new row. */
export async function nextRowId(table: typeof dishes | typeof batches): Promise<number> {
  const [{ max }] = await getDb()
    .select({ max: sql<number | null>`MAX(${table.id})` })
    .from(table);
  return (max ?? 0) + 1;
}

export async function createDish(input: DishInput, now = new Date()): Promise<number> {
  const id = await nextRowId(dishes);
  try {
    await getDb()
      .insert(dishes)
      .values({ id, ...input, createdAt: now });
  } catch (error) {
    if (isConstraintError(error, "UNIQUE")) throw new DuplicateNameError();
    throw error;
  }
  return id;
}

export async function updateDish(id: number, input: DishInput): Promise<void> {
  try {
    await getDb().update(dishes).set(input).where(eq(dishes.id, id));
  } catch (error) {
    if (isConstraintError(error, "UNIQUE")) throw new DuplicateNameError();
    throw error;
  }
}

export async function archiveDish(id: number, now = new Date()): Promise<void> {
  await getDb()
    .update(dishes)
    .set({ archivedAt: now })
    .where(and(eq(dishes.id, id), isNull(dishes.archivedAt)));
}

/** Throws DuplicateNameError when an active dish already uses the name. */
export async function restoreDish(id: number): Promise<void> {
  try {
    await getDb()
      .update(dishes)
      .set({ archivedAt: null })
      .where(and(eq(dishes.id, id), isNotNull(dishes.archivedAt)));
  } catch (error) {
    if (isConstraintError(error, "UNIQUE")) throw new DuplicateNameError();
    throw error;
  }
}

/** True when an active dish (other than `exceptId`) has this name key. */
export async function activeNameTaken(nameKey: string, exceptId?: number): Promise<boolean> {
  const rows = await getDb()
    .select({ id: dishes.id })
    .from(dishes)
    .where(and(eq(dishes.nameKey, nameKey), isNull(dishes.archivedAt)));
  return rows.some((r) => r.id !== exceptId);
}

export type DishPage = {
  dish: { id: number; name: string; shelfLifeDays: number | null; notes: string; archived: boolean };
  history: DishHistory;
};

/** The dish with its batches, boxes in the freezer and takeouts; null when unknown. */
export async function dishPage(id: number, today: string): Promise<DishPage | null> {
  const dish = await getDish(id);
  if (!dish) return null;
  const db = getDb();
  const [batchRows, boxRows, takeoutRows] = await Promise.all([
    db
      .select({ id: batches.id, frozenOn: batches.frozenOn, notes: batches.notes })
      .from(batches)
      .where(eq(batches.dishId, id))
      .orderBy(desc(batches.frozenOn)),
    db
      .select({ id: boxes.id, batchId: boxes.batchId })
      .from(boxes)
      .innerJoin(batches, eq(boxes.batchId, batches.id))
      .where(eq(batches.dishId, id)),
    db
      .select({ id: takeouts.id, boxId: takeouts.boxId, batchId: takeouts.batchId, takenOn: takeouts.takenOn })
      .from(takeouts)
      .innerJoin(batches, eq(takeouts.batchId, batches.id))
      .where(eq(batches.dishId, id)),
  ]);
  return {
    dish: {
      id: dish.id,
      name: dish.name,
      shelfLifeDays: dish.shelfLifeDays,
      notes: dish.notes,
      archived: dish.archivedAt !== null,
    },
    history: dishHistory({
      shelfLifeDays: dish.shelfLifeDays,
      today,
      batches: batchRows,
      boxes: boxRows.map((b) => ({ id: b.id, batchId: b.batchId as number })),
      takeouts: takeoutRows,
    }),
  };
}
