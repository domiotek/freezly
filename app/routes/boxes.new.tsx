import { useCallback, useEffect, useState } from "react";
import { Form, Link, data, redirect, useLocation, useNavigate, useNavigation, useRouteLoaderData } from "react-router";

import { BoxTag, SegmentedRadios, Sheet, Stepper } from "~/components/box-ui";
import {
  BOX_SIZES,
  type BoxSize,
  MAX_REGISTER_COUNT,
  MIN_REGISTER_COUNT,
  type RegistrationErrors,
  SIZE_NAMES,
  highestNumber,
  nextBoxIds,
  pluralBoxes,
  rangeLabel,
  validateRegistration,
} from "~/lib/boxes";
import { pageQuery } from "~/lib/box-actions.server";
import { RegistrationConflictError, registerBoxes } from "~/lib/boxes.server";
import { flashCookieHeader } from "~/lib/flash.server";

import type { Route } from "./+types/boxes.new";
import type { loader as boxesLoader } from "./boxes";

export const meta: Route.MetaFunction = () => [{ title: "Dodaj pudełka · Freezly" }];

type ActionData = { errors: RegistrationErrors & { form?: string }; size: string; count: string; print: boolean };

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const size = String(form.get("size") ?? "");
  const count = String(form.get("count") ?? "");
  const print = form.get("print") !== null;
  const input = validateRegistration(size, count);
  if (!input.ok) return data<ActionData>({ errors: input.errors, size, count, print }, { status: 400 });

  let ids: string[];
  try {
    ids = await registerBoxes(input.size, input.count);
  } catch (error) {
    if (!(error instanceof RegistrationConflictError)) throw error;
    return data<ActionData>({ errors: { form: "Numery właśnie się zmieniły. Spróbuj ponownie." }, size, count, print }, { status: 409 });
  }

  const word = ids.length === 1 ? "pudełko" : "pudełka";
  // "Potem przejdź do druku naklejek": open Druk naklejek with exactly the new boxes.
  const to = print ? `/boxes/print?${ids.map((id) => `box=${id}`).join("&")}` : `/boxes${pageQuery(request)}`;
  return redirect(to, {
    headers: { "Set-Cookie": flashCookieHeader(`Dodano ${word} ${rangeLabel(ids)}.`, request) },
  });
}

const DEFAULT_SIZE: BoxSize = "M";
const DEFAULT_COUNT = 6;

/** Registration sheet over the Pudełka list. */
export default function NewBoxes({ actionData }: Route.ComponentProps) {
  const list = useRouteLoaderData<typeof boxesLoader>("routes/boxes");
  const { search } = useLocation();
  const navigate = useNavigate();
  const busy = useNavigation().state === "submitting";
  const closeTo = `/boxes${search}`;
  const close = useCallback(() => navigate(closeTo, { preventScrollReset: true }), [navigate, closeTo]);

  const [size, setSize] = useState<BoxSize>(
    actionData && (BOX_SIZES as readonly string[]).includes(actionData.size) ? (actionData.size as BoxSize) : DEFAULT_SIZE,
  );
  const [count, setCount] = useState(actionData ? Number.parseInt(actionData.count, 10) : DEFAULT_COUNT);
  // The preview follows the inputs only once React runs; without JS it would show stale IDs.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const countValid = Number.isInteger(count) && count >= MIN_REGISTER_COUNT && count <= MAX_REGISTER_COUNT;
  const preview = countValid ? nextBoxIds(size, highestNumber(list?.boxes ?? [], size), count) : [];
  const errors = actionData?.errors;

  return (
    <Sheet title="Dodaj pudełka" onClose={close}>
      <Form method="post" className="sheet-form" preventScrollReset>
        <SegmentedRadios
          name="size"
          label="Rozmiar"
          value={size}
          onChange={setSize}
          options={BOX_SIZES.map((s) => ({ value: s, label: `${s}, ${SIZE_NAMES[s]}` }))}
        />
        {errors?.size && <p className="form-error">{errors.size}</p>}
        <Stepper
          name="count"
          label="Ile"
          value={count}
          min={MIN_REGISTER_COUNT}
          max={MAX_REGISTER_COUNT}
          onChange={setCount}
          invalid={Boolean(errors?.count) || (hydrated && !countValid)}
        />
        {errors?.count && <p className="form-error">{errors.count}</p>}
        {hydrated && (
          <div className="field" aria-live="polite">
            <span className="step-h">Zostaną utworzone</span>
            {preview.length > 0 ? (
              <div className="chips">
                {preview.map((id) => (
                  <BoxTag key={id} id={id} />
                ))}
              </div>
            ) : (
              <p className="note">
                Podaj liczbę od {MIN_REGISTER_COUNT} do {MAX_REGISTER_COUNT}.
              </p>
            )}
          </div>
        )}
        <label className="check">
          <input type="checkbox" name="print" value="1" defaultChecked={actionData ? actionData.print : true} />
          Potem przejdź do druku naklejek
        </label>
        {errors?.form && <p className="form-error">{errors.form}</p>}
        <div className="btns">
          <button className="btn primary big" type="submit" disabled={busy || (hydrated && !countValid)}>
            {countValid ? `Dodaj ${count} ${pluralBoxes(count)}` : "Dodaj pudełka"}
          </button>
          <Link to={closeTo} className="btn big" preventScrollReset>
            Anuluj
          </Link>
        </div>
      </Form>
    </Sheet>
  );
}
