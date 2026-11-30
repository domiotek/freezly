import { useState } from "react";
import { Form, Link, data, redirect, useNavigation } from "react-router";

import { BoxPicker, DishPicker } from "~/components/fill-ui";
import { parseBoxId, pluralBoxes } from "~/lib/boxes";
import { listBoxes } from "~/lib/boxes.server";
import { todayIn } from "~/lib/dates";
import { type FillErrors, validateFill } from "~/lib/dishes";
import { listDishes } from "~/lib/dishes.server";
import { flashCookieHeader } from "~/lib/flash.server";
import { FillRejectedError, fillBoxes } from "~/lib/freezer.server";

import type { Route } from "./+types/fill";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Napełnij pudełka" };
export const meta: Route.MetaFunction = () => [{ title: "Napełnij pudełka · Freezly" }];

export async function loader({ request }: Route.LoaderArgs) {
  const today = todayIn();
  const [dishes, { boxes }] = await Promise.all([listDishes(), listBoxes(today)]);
  const emptyBoxes = boxes.filter((b) => !b.retired && b.dishName === null).map(({ id, size, number }) => ({ id, size, number }));
  // ?box=M6 (from an empty box's page) preselects that box when it is empty.
  const preselected = new URL(request.url).searchParams
    .getAll("box")
    .flatMap((raw) => parseBoxId(raw)?.id ?? [])
    .filter((id) => emptyBoxes.some((b) => b.id === id));
  return {
    today,
    dishes: dishes
      .filter((d) => !d.archived)
      .map(({ id, name, shelfLifeDays, lastFrozenOn }) => ({ id, name, shelfLifeDays, lastFrozenOn })),
    emptyBoxes,
    preselected,
  };
}

type FillValues = { dish: string; newName: string; newShelfLife: string; frozenOn: string; notes: string; boxes: string[] };

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const text = (name: string) => String(form.get(name) ?? "");
  const values: FillValues = {
    dish: text("dish"),
    newName: text("newName"),
    newShelfLife: text("newShelfLife"),
    frozenOn: text("frozenOn"),
    notes: text("notes"),
    boxes: form.getAll("box").map(String),
  };
  const fail = (errors: FillErrors) => data({ errors, values }, { status: 400 });

  const input = validateFill({ ...values, boxIds: values.boxes }, todayIn());
  if (!input.ok) return fail(input.errors);

  let result: { dishName: string; filled: number };
  try {
    result = await fillBoxes(input.fill);
  } catch (error) {
    if (error instanceof FillRejectedError) return fail(error.errors);
    throw error;
  }

  const wanted = input.fill.boxIds.length;
  const message =
    result.filled === wanted
      ? `Zamrożono: ${result.dishName}, ${result.filled} ${pluralBoxes(result.filled)}.`
      : `Zamrożono: ${result.dishName} w ${result.filled} z ${wanted} pudełek. Pozostałe były już zajęte.`;
  return redirect("/", { headers: { "Set-Cookie": flashCookieHeader(message, request) } });
}

/** "w 1 pudełku", "w 3 pudełkach" */
const inBoxes = (n: number) => `w ${n} ${n === 1 ? "pudełku" : "pudełkach"}`;

export default function Fill({ loaderData, actionData }: Route.ComponentProps) {
  const { today, dishes, emptyBoxes, preselected } = loaderData;
  const values = actionData?.values;
  const errors: FillErrors = actionData?.errors ?? {};
  const busy = useNavigation().state === "submitting";
  const defaultBoxes = values?.boxes ?? preselected;
  const [count, setCount] = useState(defaultBoxes.length);

  if (emptyBoxes.length === 0 && !values) {
    return (
      <div className="placeholder">
        <h2>Nie masz pustych pudełek</h2>
        <p className="note">Wyjmij coś z zamrażarki albo dodaj nowe pudełka.</p>
        <Link to="/boxes/new" className="btn primary">
          Dodaj pudełka
        </Link>
      </div>
    );
  }

  return (
    <Form method="post" className="fill-form" key={actionData ? "retry" : "fresh"}>
      <div className="fill-dish">
        <DishPicker
          dishes={dishes}
          defaultDish={values?.dish ?? ""}
          defaultNewName={values?.newName ?? ""}
          defaultNewShelfLife={values?.newShelfLife ? (values.newShelfLife === "none" ? null : Number(values.newShelfLife)) : 90}
          error={errors.dish}
          newErrors={errors}
        />
      </div>
      <div className="field fill-date">
        <label htmlFor="frozenOn">Data zamrożenia</label>
        <input
          className="input"
          type="date"
          id="frozenOn"
          name="frozenOn"
          defaultValue={values?.frozenOn ?? today}
          max={today}
          required
          aria-invalid={Boolean(errors.frozenOn) || undefined}
        />
        {errors.frozenOn && <p className="form-error">{errors.frozenOn}</p>}
      </div>
      <div className="field fill-notes">
        <label htmlFor="notes">Notatka do partii (opcjonalnie)</label>
        <textarea className="input" id="notes" name="notes" rows={2} maxLength={500} defaultValue={values?.notes ?? ""} placeholder="np. wyszedł trochę za słony" />
        {errors.batchNotes && <p className="form-error">{errors.batchNotes}</p>}
      </div>
      <div className="fill-boxes">
        <BoxPicker
          name="box"
          label="Puste pudełka"
          boxes={emptyBoxes}
          defaultSelected={defaultBoxes}
          onCountChange={setCount}
          empty={<p className="note">Nie masz pustych pudełek. Dodaj nowe w zakładce Pudełka.</p>}
        />
        {errors.boxes && <p className="form-error">{errors.boxes}</p>}
      </div>
      <div className="actionbar fill-submit">
        <button className="btn primary big" type="submit" disabled={busy}>
          {count > 0 ? `Zamroź ${inBoxes(count)}` : "Zamroź"}
        </button>
      </div>
    </Form>
  );
}
