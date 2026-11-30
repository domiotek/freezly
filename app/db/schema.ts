/**
 * Drizzle schema for D1. Run `npm run db:generate` after editing, inspect the
 * SQL, then apply the migration locally and to production (see CLAUDE.md).
 *
 * Calendar dates (`frozen_on`, `taken_on`) are 'YYYY-MM-DD' strings in the
 * owner's time zone; instants (`*_at`) are unix ms. "Use by" is never stored.
 */
import { sql } from "drizzle-orm";
import { type AnySQLiteColumn, check, index, integer, sqliteTable, text, unique, uniqueIndex } from "drizzle-orm/sqlite-core";

/** Dishes are defined once and archived, never deleted. */
export const dishes = sqliteTable(
  "dishes",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    /** Trimmed, lower-cased with the pl locale: SQLite's lower() folds ASCII only. */
    nameKey: text("name_key").notNull(),
    /** NULL = no "use by" date. */
    shelfLifeDays: integer("shelf_life_days"),
    notes: text("notes").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
  },
  (t) => [uniqueIndex("dishes_active_name").on(t.nameKey).where(sql`${t.archivedAt} IS NULL`)],
);

/** One cooking session frozen into one or more boxes. */
export const batches = sqliteTable(
  "batches",
  {
    id: integer("id").primaryKey(),
    dishId: integer("dish_id")
      .notNull()
      .references(() => dishes.id),
    frozenOn: text("frozen_on").notNull(),
    notes: text("notes").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("batches_dish_id").on(t.dishId)],
);

/**
 * Physical freezer boxes. `id` (e.g. "M6") is printed on the QR sticker and is
 * never reused: boxes are retired, not deleted. `batch_id` NULL = empty.
 */
export const boxes = sqliteTable(
  "boxes",
  {
    id: text("id").primaryKey(),
    size: text("size", { enum: ["S", "M", "L"] }).notNull(),
    number: integer("number").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    retiredAt: integer("retired_at", { mode: "timestamp_ms" }),
    batchId: integer("batch_id").references((): AnySQLiteColumn => batches.id),
  },
  (t) => [
    unique("boxes_size_number_unique").on(t.size, t.number),
    check("boxes_size_check", sql`${t.size} IN ('S', 'M', 'L')`),
    index("boxes_batch_id").on(t.batchId),
  ],
);

/** A box taken out of the freezer: the dish's history. */
export const takeouts = sqliteTable(
  "takeouts",
  {
    id: integer("id").primaryKey(),
    boxId: text("box_id")
      .notNull()
      .references(() => boxes.id),
    batchId: integer("batch_id")
      .notNull()
      .references(() => batches.id),
    takenOn: text("taken_on").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("takeouts_batch_id").on(t.batchId)],
);

export type Box = typeof boxes.$inferSelect;
export type Dish = typeof dishes.$inferSelect;
export type Batch = typeof batches.$inferSelect;
