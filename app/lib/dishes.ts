/**
 * Pure dish, fill and history logic, shared by server and client. Form values
 * arrive as strings; validators return either clean values or Polish messages.
 */
import { BOX_SIZES, parseBoxId } from "./boxes";
import { daysBetween, isIsoDate } from "./dates";
import { type Expiry, expiry, isShelfLife } from "./use-by";

export const MAX_NAME_LENGTH = 80;
export const MAX_NOTES_LENGTH = 500;
/** Earliest freeze date accepted; anything older is a typo. */
export const MIN_FROZEN_ON = "2000-01-01";

export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/** Uniqueness key: SQLite's lower() folds ASCII only, so "Łazanki" needs the pl locale. */
export function dishNameKey(name: string): string {
  return cleanName(name).toLocaleLowerCase("pl");
}

/** "" or "none" = no shelf life; otherwise one of the offered day counts. undefined = invalid. */
export function parseShelfLife(raw: unknown): number | null | undefined {
  if (raw === "" || raw === "none") return null;
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return undefined;
  const days = Number(raw);
  return isShelfLife(days) ? days : undefined;
}

export type DishInput = { name: string; nameKey: string; shelfLifeDays: number | null; notes: string };
export type DishErrors = { name?: string; shelfLife?: string; notes?: string };

const str = (v: unknown) => (typeof v === "string" ? v : "");

export function validateDish(raw: {
  name: unknown;
  shelfLife: unknown;
  notes?: unknown;
}): { ok: true; dish: DishInput } | { ok: false; errors: DishErrors } {
  const errors: DishErrors = {};
  const name = cleanName(str(raw.name));
  if (!name) errors.name = "Podaj nazwę dania.";
  else if (name.length > MAX_NAME_LENGTH) errors.name = `Nazwa może mieć najwyżej ${MAX_NAME_LENGTH} znaków.`;
  const shelfLifeDays = parseShelfLife(raw.shelfLife);
  if (shelfLifeDays === undefined) errors.shelfLife = "Wybierz termin przydatności z listy.";
  const notes = str(raw.notes).trim();
  if (notes.length > MAX_NOTES_LENGTH) errors.notes = `Notatka może mieć najwyżej ${MAX_NOTES_LENGTH} znaków.`;
  if (errors.name || errors.shelfLife || errors.notes) return { ok: false, errors };
  return { ok: true, dish: { name, nameKey: dishNameKey(name), shelfLifeDays: shelfLifeDays ?? null, notes } };
}

export const DUPLICATE_NAME_MESSAGE = "Masz już danie o tej nazwie.";

export type FillInput = {
  dish: { id: number } | { new: DishInput };
  frozenOn: string;
  notes: string;
  boxIds: string[];
};
export type FillErrors = DishErrors & { dish?: string; frozenOn?: string; boxes?: string; batchNotes?: string };

/**
 * Validates the Napełnij form. `dish` is an active dish's id or "new" (then
 * `newName`/`newShelfLife` describe it); `boxIds` are the checked boxes.
 * Rules that need the database (boxes empty, dish active) are checked later.
 */
export function validateFill(
  raw: { dish: unknown; newName?: unknown; newShelfLife?: unknown; frozenOn: unknown; notes?: unknown; boxIds: unknown[] },
  today: string,
): { ok: true; fill: FillInput } | { ok: false; errors: FillErrors } {
  const errors: FillErrors = {};

  let dish: FillInput["dish"] | undefined;
  if (raw.dish === "new") {
    const result = validateDish({ name: raw.newName, shelfLife: raw.newShelfLife });
    if (result.ok) dish = { new: result.dish };
    else Object.assign(errors, result.errors);
  } else if (typeof raw.dish === "string" && /^[1-9]\d{0,9}$/.test(raw.dish)) {
    dish = { id: Number(raw.dish) };
  } else {
    errors.dish = "Wybierz danie albo dodaj nowe.";
  }

  const frozenOn = str(raw.frozenOn);
  if (!isIsoDate(frozenOn) || frozenOn < MIN_FROZEN_ON) errors.frozenOn = "Podaj poprawną datę zamrożenia.";
  else if (frozenOn > today) errors.frozenOn = "Data zamrożenia nie może być z przyszłości.";

  const notes = str(raw.notes).trim();
  if (notes.length > MAX_NOTES_LENGTH) errors.batchNotes = `Notatka może mieć najwyżej ${MAX_NOTES_LENGTH} znaków.`;

  const parsed = raw.boxIds.map((v) => (typeof v === "string" ? parseBoxId(v) : null));
  const boxIds = [...new Set(parsed.flatMap((p) => (p ? [p.id] : [])))];
  if (parsed.some((p) => p === null)) errors.boxes = "Nie ma takiego pudełka.";
  else if (boxIds.length === 0) errors.boxes = "Zaznacz co najmniej jedno puste pudełko.";

  if (!dish || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, fill: { dish, frozenOn, notes, boxIds } };
}

/** S before M before L, then numeric: S2, M9, M10. */
export function compareBoxIds(a: { id: string }, b: { id: string }): number {
  const pa = parseBoxId(a.id);
  const pb = parseBoxId(b.id);
  if (!pa || !pb) return a.id.localeCompare(b.id);
  return BOX_SIZES.indexOf(pa.size) - BOX_SIZES.indexOf(pb.size) || pa.number - pb.number;
}

export type HistoryBatch = {
  id: number;
  frozenOn: string;
  notes: string;
  /** Boxes the batch was frozen in: still frozen + taken out. */
  boxCount: number;
  eaten: number;
  /** IDs of its boxes still in the freezer, in numeric order. */
  boxIds: string[];
  /** null once every box is eaten. */
  expiry: Expiry | null;
};

export type DishHistory = {
  inFreezer: number;
  takenOut: number;
  /** Average days taken-out boxes spent frozen; null without takeouts. */
  avgDaysFrozen: number | null;
  batches: HistoryBatch[];
  takeouts: { id: number; takenOn: string; boxId: string; daysFrozen: number }[];
};

/** Aggregates a dish's rows into its page: batches newest first, takeouts newest first. */
export function dishHistory(input: {
  shelfLifeDays: number | null;
  today: string;
  batches: { id: number; frozenOn: string; notes: string }[];
  boxes: { id: string; batchId: number }[];
  takeouts: { id: number; boxId: string; batchId: number; takenOn: string }[];
}): DishHistory {
  const frozenOn = new Map(input.batches.map((b) => [b.id, b.frozenOn]));
  const takeouts = input.takeouts
    .map((t) => ({ id: t.id, takenOn: t.takenOn, boxId: t.boxId, daysFrozen: daysBetween(frozenOn.get(t.batchId) ?? t.takenOn, t.takenOn) }))
    .sort((a, b) => (a.takenOn === b.takenOn ? b.id - a.id : a.takenOn < b.takenOn ? 1 : -1));

  const batches = input.batches
    .map((b) => {
      const now = input.boxes.filter((x) => x.batchId === b.id).sort(compareBoxIds);
      const eaten = input.takeouts.filter((t) => t.batchId === b.id).length;
      return {
        id: b.id,
        frozenOn: b.frozenOn,
        notes: b.notes,
        boxCount: now.length + eaten,
        eaten,
        boxIds: now.map((x) => x.id),
        expiry: now.length ? expiry(b.frozenOn, input.shelfLifeDays, input.today) : null,
      };
    })
    .sort((a, b) => (a.frozenOn === b.frozenOn ? b.id - a.id : a.frozenOn < b.frozenOn ? 1 : -1));

  const total = takeouts.reduce((sum, t) => sum + t.daysFrozen, 0);
  return {
    inFreezer: input.boxes.length,
    takenOut: takeouts.length,
    avgDaysFrozen: takeouts.length ? Math.round(total / takeouts.length) : null,
    batches,
    takeouts,
  };
}
