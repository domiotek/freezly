import { Link, Outlet, useMatches, useParams } from "react-router";

import { BatchCard } from "~/components/freezer-ui";
import { SplitView } from "~/components/split-view";
import { todayIn } from "~/lib/dates";
import { freezerOverview } from "~/lib/freezer.server";

import type { Route } from "./+types/freezer";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Zamrażarka" };
export const meta: Route.MetaFunction = () => [{ title: "Zamrażarka · Freezly" }];

export async function loader() {
  return freezerOverview(todayIn());
}

/** What is in the freezer, earliest "use by" first. `/b/:id` opens beside it. */
export default function Freezer({ loaderData: { full, empty, expired, batches } }: Route.ComponentProps) {
  const { id: openBox } = useParams();
  const hasDetail = useMatches().at(-1)?.id === "routes/box-page";

  return (
    <SplitView
      label="Zawartość zamrażarki"
      detail={hasDetail ? <Outlet /> : null}
      placeholder={batches.length ? "Wybierz pudełko, żeby zobaczyć szczegóły." : null}
    >
      <div className="stats">
        <div className="stat">
          <b>{full}</b>
          <span>pełnych</span>
        </div>
        <div className="stat">
          <b>{empty}</b>
          <span>pustych</span>
        </div>
        <div className={`stat${expired ? " alert" : ""}`}>
          <b>{expired}</b>
          <span>po terminie</span>
        </div>
      </div>
      {batches.length === 0 ? (
        <div className="placeholder">
          <h2>Zamrażarka jest pusta</h2>
          {empty > 0 ? (
            <>
              <p className="note">Zamroź coś w pustych pudełkach, a zobaczysz to tutaj z terminem do zjedzenia.</p>
              <Link to="/fill" className="btn primary">
                Napełnij pudełka
              </Link>
            </>
          ) : (
            <>
              <p className="note">Najpierw dodaj pudełka, które masz w domu.</p>
              <Link to="/boxes/new" className="btn primary">
                Dodaj pudełka
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="section-h">
            <h2>W zamrażarce</h2>
            <span>najkrótszy termin na górze</span>
          </div>
          <div className="list">
            {batches.map((b) => (
              <BatchCard
                key={b.id}
                dish={b.dish}
                frozenOn={b.frozenOn}
                ageDays={b.ageDays}
                expiry={b.expiry}
                boxIds={b.boxIds}
                selected={openBox !== undefined && b.boxIds.includes(openBox)}
                boxHref={(id) => `/b/${id}`}
              />
            ))}
          </div>
        </>
      )}
    </SplitView>
  );
}
