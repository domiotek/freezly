import { useCallback } from "react";
import { Form, Link, data, redirect, useLocation, useNavigate, useNavigation, useRouteLoaderData } from "react-router";

import { Sheet } from "~/components/box-ui";
import { DishFields } from "~/components/fill-ui";
import { DUPLICATE_NAME_MESSAGE, type DishErrors, validateDish } from "~/lib/dishes";
import { DuplicateNameError, activeNameTaken, getDish, updateDish } from "~/lib/dishes.server";
import { flashCookieHeader } from "~/lib/flash.server";

import type { Route } from "./+types/dish.edit";
import type { loader as dishLoader } from "./dish";

export async function action({ request, params }: Route.ActionArgs) {
  const dish = /^[1-9]\d{0,9}$/.test(params.id) ? await getDish(Number(params.id)) : null;
  if (!dish) throw data("Nie ma takiego dania.", { status: 404 });

  const form = await request.formData();
  const values = { name: String(form.get("name") ?? ""), shelfLife: String(form.get("shelfLife") ?? ""), notes: String(form.get("notes") ?? "") };
  const fail = (errors: DishErrors) => data({ errors, values }, { status: 400 });

  const input = validateDish(values);
  if (!input.ok) return fail(input.errors);
  // An archived dish may keep a name that an active dish now uses; it only clashes on restore.
  if (!dish.archivedAt && (await activeNameTaken(input.dish.nameKey, dish.id))) return fail({ name: DUPLICATE_NAME_MESSAGE });
  try {
    await updateDish(dish.id, input.dish);
  } catch (error) {
    if (error instanceof DuplicateNameError) return fail({ name: DUPLICATE_NAME_MESSAGE });
    throw error;
  }
  const query = new URL(request.url).searchParams;
  query.delete("_routes");
  return redirect(`/dishes/${dish.id}${query.size ? `?${query}` : ""}`, {
    headers: { "Set-Cookie": flashCookieHeader("Zapisano zmiany.", request) },
  });
}

/** Edit sheet over the dish page. */
export default function EditDish({ actionData }: Route.ComponentProps) {
  const page = useRouteLoaderData<typeof dishLoader>("routes/dish")?.page;
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const busy = useNavigation().state === "submitting";
  const closeTo = pathname.replace(/\/edit$/, "") + search;
  const close = useCallback(() => navigate(closeTo, { preventScrollReset: true }), [navigate, closeTo]);
  if (!page) return null;

  const v = actionData?.values;
  return (
    <Sheet title="Edytuj danie" onClose={close}>
      <Form method="post" className="sheet-form" preventScrollReset>
        <DishFields
          defaults={{
            name: v?.name ?? page.dish.name,
            shelfLifeDays: v ? (v.shelfLife === "none" || v.shelfLife === "" ? null : Number(v.shelfLife)) : page.dish.shelfLifeDays,
            notes: v?.notes ?? page.dish.notes,
          }}
          errors={actionData?.errors}
        />
        <p className="note">Zmiana terminu przydatności dotyczy też partii, które już są w zamrażarce.</p>
        <div className="btns">
          <button className="btn primary big" type="submit" disabled={busy}>
            Zapisz zmiany
          </button>
          <Link to={closeTo} className="btn big" preventScrollReset>
            Anuluj
          </Link>
        </div>
      </Form>
    </Sheet>
  );
}
