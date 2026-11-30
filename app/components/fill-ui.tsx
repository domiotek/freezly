/*
 * Form pieces of Napełnij (and later label printing). Inputs are uncontrolled
 * and styled with :has(:checked), so they look and work the same without
 * JavaScript; JS only adds search, the new-dish toggle and live counts.
 */
import { type ReactNode, useState } from "react";

import { type BoxSize, SIZE_NAMES, groupBySize } from "~/lib/boxes";
import { formatShort } from "~/lib/dates";
import type { DishErrors } from "~/lib/dishes";
import { useHydrated } from "~/lib/use-hydrated";
import { SHELF_LIFE_OPTIONS, shelfLifeLabel } from "~/lib/use-by";

export type PickableDish = { id: number; name: string; shelfLifeDays: number | null; lastFrozenOn: string | null };

/** Shelf-life select; value "none" = no date. */
export function ShelfLifeSelect({ id, name, defaultValue, invalid }: { id: string; name: string; defaultValue: number | null; invalid?: boolean }) {
  return (
    <select className="input" id={id} name={name} defaultValue={defaultValue === null ? "none" : String(defaultValue)} aria-invalid={invalid || undefined}>
      {SHELF_LIFE_OPTIONS.map((o) => (
        <option key={o.label} value={o.days === null ? "none" : o.days}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/**
 * Pick an active dish or describe a new one. Submits `dish` (an id or "new"),
 * plus `newName` and `newShelfLife` for a new dish.
 */
export function DishPicker({
  dishes,
  defaultDish,
  defaultNewName,
  defaultNewShelfLife,
  error,
  newErrors,
}: {
  dishes: PickableDish[];
  defaultDish: string;
  defaultNewName: string;
  defaultNewShelfLife: number | null;
  error?: string;
  newErrors?: DishErrors;
}) {
  const hydrated = useHydrated();
  const [mode, setMode] = useState<"pick" | "new">(defaultDish === "new" || dishes.length === 0 ? "new" : "pick");
  const [picked, setPicked] = useState(defaultDish);
  const [q, setQ] = useState("");
  const [newName, setNewName] = useState(defaultNewName);

  const query = q.trim().toLocaleLowerCase("pl");
  const shown = dishes.filter((d) => !query || String(d.id) === picked || d.name.toLocaleLowerCase("pl").includes(query));
  const showNew = !hydrated || mode === "new";
  const showList = !hydrated || mode === "pick";

  const startNew = (name: string) => {
    setNewName(name);
    setMode("new");
  };

  return (
    <fieldset className="field">
      <legend className="step-h">Danie</legend>
      {showList && (
        <>
          {hydrated && dishes.length > 5 && (
            <input
              className="input"
              type="search"
              placeholder="Szukaj dania"
              aria-label="Szukaj dania"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.currentTarget.value)}
            />
          )}
          <div className="pick">
            {shown.map((d) => (
              <label key={d.id}>
                <input
                  type="radio"
                  name="dish"
                  value={d.id}
                  defaultChecked={String(d.id) === defaultDish}
                  onChange={() => setPicked(String(d.id))}
                  className="visually-hidden"
                />
                <span>
                  <span className="nm">{d.name}</span>
                  <br />
                  <span className="sub">
                    termin {shelfLifeLabel(d.shelfLifeDays)}
                    {d.lastFrozenOn && `, ostatnio ${formatShort(d.lastFrozenOn)}`}
                  </span>
                </span>
                <i className="radio" aria-hidden="true" />
              </label>
            ))}
            {hydrated && shown.length === 0 && (
              <button type="button" onClick={() => startNew(q.trim())}>
                <span className="sub">Brak „{q.trim()}”. Dodaj jako nowe danie.</span>
              </button>
            )}
            {!hydrated && (
              <label>
                <input type="radio" name="dish" value="new" defaultChecked={defaultDish === "new"} className="visually-hidden" />
                <span className="nm">Nowe danie (wpisz poniżej)</span>
                <i className="radio" aria-hidden="true" />
              </label>
            )}
          </div>
          {hydrated && (
            <button type="button" className="link" onClick={() => startNew(q.trim())}>
              + Nowe danie
            </button>
          )}
        </>
      )}
      {error && <p className="form-error">{error}</p>}
      {showNew && (
        <div className="newdish">
          {hydrated && <input type="hidden" name="dish" value="new" />}
          <div className="field">
            <label htmlFor="newName">Nazwa nowego dania</label>
            <input
              className="input"
              id="newName"
              name="newName"
              placeholder="np. Kotlety z indyka"
              maxLength={80}
              value={newName}
              onChange={(e) => setNewName(e.currentTarget.value)}
              aria-invalid={Boolean(newErrors?.name) || undefined}
            />
            {newErrors?.name && <p className="form-error">{newErrors.name}</p>}
          </div>
          <div className="field">
            <label htmlFor="newShelfLife">Termin przydatności</label>
            <ShelfLifeSelect id="newShelfLife" name="newShelfLife" defaultValue={defaultNewShelfLife} invalid={Boolean(newErrors?.shelfLife)} />
            {newErrors?.shelfLife && <p className="form-error">{newErrors.shelfLife}</p>}
          </div>
          {hydrated && dishes.length > 0 && (
            <button
              type="button"
              className="link quiet"
              onClick={() => {
                // Back to the full list: a leftover query would hide every dish.
                setQ("");
                setMode("pick");
              }}
            >
              Wybierz istniejące danie
            </button>
          )}
        </div>
      )}
    </fieldset>
  );
}

/** Check grid of boxes grouped by size. Submits each checked box as `name`. */
export function BoxPicker({
  name,
  label,
  boxes,
  defaultSelected,
  onCountChange,
  empty,
}: {
  name: string;
  label: string;
  boxes: { id: string; size: BoxSize; number: number }[];
  defaultSelected: string[];
  onCountChange?: (count: number) => void;
  empty: ReactNode;
}) {
  return (
    <fieldset
      className="field"
      onChange={(e) => onCountChange?.(e.currentTarget.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`).length)}
    >
      <legend className="step-h">
        {label} ({boxes.length})
      </legend>
      {boxes.length === 0
        ? empty
        : groupBySize(boxes).map((g) => (
            <div className="sizegroup" key={g.size}>
              <h3>
                {g.size}, {SIZE_NAMES[g.size]}
              </h3>
              <div className="boxgrid">
                {g.boxes.map((b) => (
                  <label key={b.id} className="boxsel">
                    <input type="checkbox" name={name} value={b.id} defaultChecked={defaultSelected.includes(b.id)} className="visually-hidden" />
                    {b.id}
                  </label>
                ))}
              </div>
            </div>
          ))}
    </fieldset>
  );
}

/** Name, shelf life and notes of a dish, for the new-dish and edit sheets. */
export function DishFields({
  defaults,
  errors,
}: {
  defaults: { name: string; shelfLifeDays: number | null; notes: string };
  errors?: DishErrors;
}) {
  return (
    <>
      <div className="field">
        <label htmlFor="dishName">Nazwa</label>
        <input
          className="input"
          id="dishName"
          name="name"
          defaultValue={defaults.name}
          placeholder="np. Kotlety z indyka"
          maxLength={80}
          required
          aria-invalid={Boolean(errors?.name) || undefined}
        />
        {errors?.name && <p className="form-error">{errors.name}</p>}
      </div>
      <div className="field">
        <label htmlFor="dishShelfLife">Termin przydatności</label>
        <ShelfLifeSelect id="dishShelfLife" name="shelfLife" defaultValue={defaults.shelfLifeDays} invalid={Boolean(errors?.shelfLife)} />
        {errors?.shelfLife && <p className="form-error">{errors.shelfLife}</p>}
      </div>
      <div className="field">
        <label htmlFor="dishNotes">Notatka</label>
        <textarea className="input" id="dishNotes" name="notes" rows={2} maxLength={500} defaultValue={defaults.notes} placeholder="opcjonalnie" />
        {errors?.notes && <p className="form-error">{errors.notes}</p>}
      </div>
    </>
  );
}
