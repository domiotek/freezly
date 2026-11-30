import { useCallback } from "react";
import { Form, Link, data, redirect, useLocation, useNavigate, useNavigation } from "react-router";

import { Sheet } from "~/components/box-ui";
import { DishFields } from "~/components/fill-ui";
import { DUPLICATE_NAME_MESSAGE, type DishErrors, validateDish } from "~/lib/dishes";
import { DuplicateNameError, activeNameTaken, createDish } from "~/lib/dishes.server";
import { flashCookieHeader } from "~/lib/flash.server";

import type { Route } from "./+types/dishes.new";

export const meta: Route.MetaFunction = () => [{ title: "Nowe danie · Freezly" }];

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const values = { name: String(form.get("name") ?? ""), shelfLife: String(form.get("shelfLife") ?? ""), notes: String(form.get("notes") ?? "") };
  const fail = (errors: DishErrors) => data({ errors, values }, { status: 400 });

  const input = validateDish(values);
  if (!input.ok) return fail(input.errors);
  if (await activeNameTaken(input.dish.nameKey)) return fail({ name: DUPLICATE_NAME_MESSAGE });
  let id: number;
  try {
    id = await createDish(input.dish);
  } catch (error) {
    if (error instanceof DuplicateNameError) return fail({ name: DUPLICATE_NAME_MESSAGE });
    throw error;
  }
  return redirect(`/dishes/${id}`, { headers: { "Set-Cookie": flashCookieHeader(`Dodano danie: ${input.dish.name}.`, request) } });
}

/** New-dish sheet over the Dania list. */
export default function NewDish({ actionData }: Route.ComponentProps) {
  const { search } = useLocation();
  const navigate = useNavigate();
  const busy = useNavigation().state === "submitting";
  const closeTo = `/dishes${search}`;
  const close = useCallback(() => navigate(closeTo, { preventScrollReset: true }), [navigate, closeTo]);
  const v = actionData?.values;

  return (
    <Sheet title="Nowe danie" onClose={close}>
      <Form method="post" className="sheet-form" preventScrollReset>
        <DishFields
          defaults={{
            name: v?.name ?? "",
            shelfLifeDays: v ? (v.shelfLife === "none" || v.shelfLife === "" ? null : Number(v.shelfLife)) : 90,
            notes: v?.notes ?? "",
          }}
          errors={actionData?.errors}
        />
        <div className="btns">
          <button className="btn primary big" type="submit" disabled={busy}>
            Zapisz danie
          </button>
          <Link to={closeTo} className="btn big" preventScrollReset>
            Anuluj
          </Link>
        </div>
      </Form>
    </Sheet>
  );
}
