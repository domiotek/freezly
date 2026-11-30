/* Freezer UI pieces ported from the mockups (design/mockups/index.html). Styles live in app.css. */
import type { ReactNode } from "react";
import { Link } from "react-router";

import { daysLabel, formatShort } from "~/lib/dates";
import type { Expiry } from "~/lib/use-by";

/** "do 12 lut", "zjedz w 9 dni", "termin mija dziś", "po terminie 7 dni", "bez terminu". */
export function statusText(e: Expiry): string {
  if (e.status === "none" || e.useBy === null || e.daysLeft === null) return "bez terminu";
  if (e.status === "expired") return `po terminie ${daysLabel(-e.daysLeft)}`;
  if (e.status === "soon") return e.daysLeft === 0 ? "termin mija dziś" : `zjedz w ${daysLabel(e.daysLeft)}`;
  return `do ${formatShort(e.useBy)}`;
}

export function StatusPill({ expiry }: { expiry: Expiry }) {
  return <span className={`pill ${expiry.status}`}>{statusText(expiry)}</span>;
}

/** Share of the shelf life used; decorative, the pill carries the meaning. */
export function UseByBar({ expiry }: { expiry: Expiry }) {
  return (
    <div className="bar" aria-hidden="true">
      <i className={expiry.status} style={{ width: `${expiry.status === "none" ? 0 : Math.max(4, expiry.percentUsed)}%` }} />
    </div>
  );
}

/** Box IDs as links to their pages. */
export function BoxChips({ ids, to }: { ids: string[]; to: (id: string) => string }) {
  return (
    <div className="chips">
      {ids.map((id) => (
        <Link key={id} to={to(id)} className="tag" preventScrollReset>
          {id}
        </Link>
      ))}
    </div>
  );
}

/** One batch in the freezer overview. */
export function BatchCard({
  dish,
  frozenOn,
  ageDays,
  expiry,
  boxIds,
  selected,
  boxHref,
}: {
  dish: { id: number; name: string };
  frozenOn: string;
  ageDays: number;
  expiry: Expiry;
  boxIds: string[];
  selected?: boolean;
  boxHref: (id: string) => string;
}) {
  return (
    <article className={`card${expiry.status === "expired" ? " expired" : ""}${selected ? " sel" : ""}`}>
      <div className="card-top">
        <h3>
          <Link to={`/dishes/${dish.id}`} className="card-title">
            {dish.name}
          </Link>
        </h3>
        <StatusPill expiry={expiry} />
      </div>
      <div className="meta">
        zamrożone {formatShort(frozenOn)}, {ageDays === 0 ? "dzisiaj" : `${daysLabel(ageDays)} temu`}
      </div>
      <UseByBar expiry={expiry} />
      <BoxChips ids={boxIds} to={boxHref} />
    </article>
  );
}

/** Label/value pairs, e.g. "Zamrożone: 12 lis 2026". */
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="facts">
      {items.map(([label, value]) => (
        <div key={label} className="fact">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
