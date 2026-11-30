import { Form, Link, Outlet, useLocation, useMatches, useParams, useSubmit } from "react-router";

import { SplitView } from "~/components/split-view";
import { formatShort } from "~/lib/dates";
import { listDishes } from "~/lib/dishes.server";
import { shelfLifeLabel } from "~/lib/use-by";

import type { Route } from "./+types/dishes";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Dania" };
export const meta: Route.MetaFunction = () => [{ title: "Dania · Freezly" }];

export async function loader({ request }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") ?? "").trim().slice(0, 80);
  const showArchived = params.get("archived") === "1";
  const all = await listDishes();
  const query = q.toLocaleLowerCase("pl");
  const matches = (name: string) => !query || name.toLocaleLowerCase("pl").includes(query);
  return {
    q,
    showArchived,
    total: all.length,
    active: all.filter((d) => !d.archived && matches(d.name)),
    archived: all.filter((d) => d.archived && matches(d.name)),
    archivedCount: all.filter((d) => d.archived).length,
  };
}

export default function Dishes({ loaderData }: Route.ComponentProps) {
  const { q, showArchived, total, active, archived, archivedCount } = loaderData;
  const { search } = useLocation();
  const { id: openId } = useParams();
  const submit = useSubmit();
  const child = useMatches().at(-1)?.id;
  const hasDetail = child === "routes/dish" || child === "routes/dish.edit";
  const hasSheet = child === "routes/dishes.new";

  const query = new URLSearchParams(search);
  query.delete("archived");
  const toggleArchived = new URLSearchParams(query);
  if (!showArchived) toggleArchived.set("archived", "1");
  const toggleHref = `/dishes${toggleArchived.size ? `?${toggleArchived}` : ""}`;

  const row = (d: (typeof active)[number]) => {
    const current = String(d.id) === openId;
    return (
      <Link
        key={d.id}
        to={`/dishes/${d.id}${search}`}
        className={current ? "cur" : undefined}
        aria-current={current ? "page" : undefined}
        preventScrollReset
      >
        <span>
          <span className="nm">{d.name}</span>
          <br />
          <span className="sub">
            {d.archived
              ? "zarchiwizowane"
              : `termin ${shelfLifeLabel(d.shelfLifeDays)}${d.lastFrozenOn ? `, ostatnio ${formatShort(d.lastFrozenOn)}` : ""}`}
          </span>
        </span>
        {d.inFreezer > 0 && (
          <span className="tag" aria-label={`${d.inFreezer} w zamrażarce`}>
            {d.inFreezer}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      <SplitView
        label="Lista dań"
        detail={hasDetail ? <Outlet /> : null}
        placeholder={total ? "Wybierz danie, żeby zobaczyć partie i historię." : null}
      >
        {total === 0 ? (
          <div className="placeholder">
            <h2>Nie masz jeszcze dań</h2>
            <p className="note">Danie definiujesz raz, z terminem przydatności. Potem wybierasz je przy napełnianiu pudełek.</p>
            <Link to="/dishes/new" className="btn primary" preventScrollReset>
              Dodaj pierwsze danie
            </Link>
          </div>
        ) : (
          <>
            <Form method="get" role="search" className="dish-search" onChange={(e) => submit(e.currentTarget, { replace: true, preventScrollReset: true })}>
              <input
                className="input"
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Szukaj dania"
                aria-label="Szukaj dania"
                autoComplete="off"
              />
              {showArchived && <input type="hidden" name="archived" value="1" />}
              <noscript>
                <button className="btn" type="submit">
                  Szukaj
                </button>
              </noscript>
            </Form>
            {active.length > 0 ? <div className="pick">{active.map(row)}</div> : <p className="note">Nic nie znaleziono.</p>}
            {archivedCount > 0 && (
              <Link to={toggleHref} className="link quiet" replace preventScrollReset>
                {showArchived ? "Ukryj zarchiwizowane" : `Pokaż zarchiwizowane (${archivedCount})`}
              </Link>
            )}
            {showArchived && archived.length > 0 && <div className="pick">{archived.map(row)}</div>}
            <div className="actionbar">
              <Link to={`/dishes/new${search}`} className="btn primary" preventScrollReset>
                + Nowe danie
              </Link>
            </div>
          </>
        )}
      </SplitView>
      {hasSheet && <Outlet />}
    </>
  );
}
