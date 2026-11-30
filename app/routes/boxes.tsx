import { Link, Outlet, useLocation, useMatches, useParams } from "react-router";

import { BoxTile, SegmentedLinks } from "~/components/box-ui";
import { PrintIcon } from "~/components/icons";
import { type BoxFilter, SIZE_NAMES, groupBySize, parseBoxFilter } from "~/lib/boxes";
import { listBoxes } from "~/lib/boxes.server";

import type { Route } from "./+types/boxes";
import type { PageHandle } from "./layout";

export const handle: PageHandle = { title: "Pudełka" };
export const meta: Route.MetaFunction = () => [{ title: "Pudełka · Freezly" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { boxes, counts } = await listBoxes();
  return {
    filter: parseBoxFilter(new URL(request.url).searchParams.get("state")),
    counts,
    // Every box, retired included: the registration sheet previews the next IDs from it.
    boxes: boxes.map((b) => ({ id: b.id, size: b.size, number: b.number, retired: b.retiredAt !== null })),
  };
}

const FILTERS: { value: BoxFilter; label: string; none: string }[] = [
  { value: "all", label: "Wszystkie", none: "" },
  { value: "empty", label: "Puste", none: "Brak pustych pudełek." },
  { value: "full", label: "Pełne", none: "Brak pełnych pudełek." },
];

export default function Boxes({ loaderData: { filter, counts, boxes } }: Route.ComponentProps) {
  const { search } = useLocation();
  const { id: selected } = useParams();
  const child = useMatches().at(-1)?.id;
  const hasDetail = child === "routes/boxes.detail";
  const hasSheet = child === "routes/boxes.new";

  const live = boxes.filter((b) => !b.retired);
  // Until dishes-and-batches every box in use is empty.
  const shown = filter === "full" ? [] : live;
  const retired = groupBySize(boxes.filter((b) => b.retired)).flatMap((g) => g.boxes);
  const noBoxes = boxes.length === 0;
  const filterHref = (value: BoxFilter) => (value === "all" ? "/boxes" : `/boxes?state=${value}`);

  return (
    <>
      <div className={`boxes-layout${hasDetail ? " has-detail" : ""}`}>
        <section className="boxes-list" aria-label="Lista pudełek">
          {noBoxes ? (
            <div className="placeholder">
              <h2>Nie masz jeszcze pudełek</h2>
              <p className="note">
                Dodaj pudełka, które masz w domu. Każde dostanie ID z rozmiarem, np. M1, do wydrukowania na naklejce.
              </p>
              <Link to={`/boxes/new${search}`} className="btn primary" preventScrollReset>
                Dodaj pierwsze pudełka
              </Link>
            </div>
          ) : (
            <>
              <div className="stats">
                {counts.map((c) => (
                  <div className="stat" key={c.size}>
                    <b>{c.total}</b>
                    <span>
                      {c.size}, {SIZE_NAMES[c.size]}, puste {c.empty}
                    </span>
                  </div>
                ))}
              </div>
              <SegmentedLinks
                label="Filtr pudełek"
                options={FILTERS.map((f) => ({ to: filterHref(f.value), label: f.label, on: f.value === filter }))}
              />
              {shown.length === 0 ? (
                <p className="note">{FILTERS.find((f) => f.value === filter)?.none || "Brak pudełek w użyciu."}</p>
              ) : (
                groupBySize(shown).map((g) => (
                  <div className="sizegroup" key={g.size}>
                    <h3>
                      {g.size}, {SIZE_NAMES[g.size]}
                    </h3>
                    <div className="tiles">
                      {g.boxes.map((b) => (
                        <BoxTile key={b.id} id={b.id} to={`/boxes/${b.id}${search}`} status="puste" selected={b.id === selected} />
                      ))}
                    </div>
                  </div>
                ))
              )}
              {retired.length > 0 && (
                <p className="note">
                  Wycofane:{" "}
                  {retired.map((b, i) => (
                    <span key={b.id}>
                      {i > 0 && ", "}
                      <Link to={`/boxes/${b.id}${search}`} preventScrollReset>
                        {b.id}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
            </>
          )}
          {!noBoxes && (
            <div className="actionbar">
              <Link to="/boxes/print" className="btn">
                <PrintIcon />
                Drukuj naklejki
              </Link>
              <Link to={`/boxes/new${search}`} className="btn primary" preventScrollReset>
                Dodaj pudełka
              </Link>
            </div>
          )}
        </section>
        {hasDetail ? (
          <Outlet />
        ) : (
          !noBoxes && (
            <aside className="detail detail-empty">
              <p className="empty-detail">Wybierz pudełko, żeby zobaczyć szczegóły.</p>
            </aside>
          )
        )}
      </div>
      {hasSheet && <Outlet />}
    </>
  );
}
