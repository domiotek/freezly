/**
 * Drizzle schema for D1. Run `npm run db:generate` after editing, then apply
 * the migration locally and to production (see CLAUDE.md).
 */
import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";

/**
 * Physical freezer boxes. `id` (e.g. "M6") is printed on the QR sticker and is
 * never reused: boxes are retired, not deleted. Empty = no batch (the
 * `batch_id` column arrives with dishes-and-batches).
 */
export const boxes = sqliteTable(
  "boxes",
  {
    id: text("id").primaryKey(),
    size: text("size", { enum: ["S", "M", "L"] }).notNull(),
    number: integer("number").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    retiredAt: integer("retired_at", { mode: "timestamp_ms" }),
  },
  (t) => [
    unique("boxes_size_number_unique").on(t.size, t.number),
    check("boxes_size_check", sql`${t.size} IN ('S', 'M', 'L')`),
  ],
);

export type Box = typeof boxes.$inferSelect;
