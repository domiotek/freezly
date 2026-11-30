import { Form, Link, Outlet, data, redirect, useLocation, useNavigation } from "react-router";

import { BoxChips, StatusPill } from "~/components/freezer-ui";
import { DetailPanel } from "~/components/split-view";
import { pluralBoxes } from "~/lib/boxes";
import { daysLabel, formatLong, todayIn } from "~/lib/dates";
import { DuplicateNameError, archiveDish, dishPage, getDish, restoreDish } from "~/lib/dishes.server";
import { flashCookieHeader } from "~/lib/flash.server";
import { shelfLifeLabel } from "~/lib/use-by";

import type { Route } from "./+types/dish";
import type { PageHandle } from "./layout";

type DishData = Awaited<ReturnType<typeof loader>>["data"];

export const handle: PageHandle<DishData> = {
  title: (d) => (d.page ? d.page.dish.name : "Nieznane danie"),
  back: "/dishes",
};

export const meta: Route.MetaFunction = ({ loaderData }) => [{ title: `${loaderData?.page?.dish.name ?? "Danie"} · Freezly` }];

const parseId = (raw: string) => (/^[1-9]\d{0,9}$/.test(raw) ? Number(raw) : null);

export async function loader({ params }: Route.LoaderArgs) {
  const id = parseId(params.id);
  const page = id ? await dishPage(id, todayIn()) : null;
  return data({ page }, { status: page ? 200 : 404 });
}

export async function action({ request, params }: Route.ActionArgs) {
  const id = parseId(params.id);
  const dish = id ? await getDish(id) : null;
  if (!dish) throw data("Nie ma takiego dania.", { status: 404 });
  const intent = (await request.formData()).get("intent");

  let message: string;
  if (intent === "archive") {
    await archiveDish(dish.id);
    message = "Danie zarchiwizowane. Historia została zachowana.";
  } else if (intent === "restore") {
    try {
      await restoreDish(dish.id);
      message = "Danie przywrócone.";
    } catch (error) {
      if (!(error instanceof DuplicateNameError)) throw error;
      message = "Masz już aktywne danie o tej nazwie. Zmień nazwę jednego z nich i spróbuj ponownie.";
    }
  } else {
    throw data("Nieznana operacja.", { status: 400 });
  }
  return redirect(`/dishes/${dish.id}`, { headers: { "Set-Cookie": flashCookieHeader(message, request) } });
}

/** A dish with its batches and takeout history: beside the list on desktop, full page on phones. */
export default function Dish({ loaderData: { page } }: Route.ComponentProps) {
  const { search } = useLocation();
  const busy = useNavigation().state === "submitting";
  const closeTo = `/dishes${search}`;

  if (!page) {
    return (
      <DetailPanel kind="Danie" label="Nieznane danie" closeTo={closeTo}>
        <div className="hero-state">
          <h2>Nie ma takiego dania</h2>
          <p>Sprawdź adres albo wybierz danie z listy.</p>
          <Link to="/dishes" className="btn">
            Przejdź do dań
          </Link>
        </div>
      </DetailPanel>
    );
  }

  const { dish, history } = page;
  return (
    <DetailPanel kind="Danie" label={dish.name} closeTo={closeTo}>
      <div className="field">
        <h2 className="dish-heading">{dish.name}</h2>
        <span className="meta">
          Termin przydatności: {shelfLifeLabel(dish.shelfLifeDays)}
          {dish.archived && ", zarchiwizowane"}
        </span>
        {dish.notes && <p className="dish-notes">{dish.notes}</p>}
      </div>
      <div className="stats">
        <div className="stat">
          <b>{history.inFreezer}</b>
          <span>w zamrażarce</span>
        </div>
        <div className="stat">
          <b>{history.takenOut}</b>
          <span>zjedzonych</span>
        </div>
        <div className="stat">
          <b>{history.avgDaysFrozen ?? "–"}</b>
          <span>śr. dni w zamr.</span>
        </div>
      </div>

      <div className="section-h">
        <h2>Partie</h2>
        <span>{history.batches.length}</span>
      </div>
      {history.batches.length === 0 ? (
        <p className="note">To danie nie było jeszcze mrożone.</p>
      ) : (
        <div className="list">
          {history.batches.map((b) => (
            <div className="card" key={b.id}>
              <div className="card-top">
                <span>
                  <b>{formatLong(b.frozenOn)}</b>
                  <br />
                  <span className="meta">
                    {b.boxCount} {pluralBoxes(b.boxCount)}, zjedzone {b.eaten}
                  </span>
                </span>
                {b.expiry ? <StatusPill expiry={b.expiry} /> : <span className="pill none">zjedzona</span>}
              </div>
              {b.notes && <span className="meta">{b.notes}</span>}
              {b.boxIds.length > 0 && <BoxChips ids={b.boxIds} to={(id) => `/b/${id}`} />}
            </div>
          ))}
        </div>
      )}

      <div className="section-h">
        <h2>Historia wyjęć</h2>
        <span>{history.takeouts.length}</span>
      </div>
      {history.takeouts.length === 0 ? (
        <p className="note">Jeszcze nic nie wyjęto.</p>
      ) : (
        <div className="hist">
          {history.takeouts.map((t) => (
            <div key={t.id}>
              <b>{formatLong(t.takenOn)}</b>
              <span>
                {t.boxId}, {daysLabel(t.daysFrozen)} w zamrażarce
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="actionbar detail-actions">
        <Link to={`/dishes/${dish.id}/edit${search}`} className="btn" preventScrollReset>
          Edytuj
        </Link>
        <Form method="post" preventScrollReset className="grow">
          <button className="btn" type="submit" name="intent" value={dish.archived ? "restore" : "archive"} disabled={busy}>
            {dish.archived ? "Przywróć" : "Archiwizuj"}
          </button>
        </Form>
      </div>
      <Outlet />
    </DetailPanel>
  );
}
