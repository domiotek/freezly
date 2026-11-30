import { Link, useLocation } from "react-router";

import { BoxDetail } from "~/components/box-detail";
import { boxAction, loadBoxDetail, type BoxDetailData } from "~/lib/box-actions.server";

import type { Route } from "./+types/boxes.detail";
import type { PageHandle } from "./layout";

export const handle: PageHandle<BoxDetailData> = {
  title: (box) => (box.state === "missing" ? "Nieznane pudełko" : `Pudełko ${box.id}`),
  back: "/boxes",
};

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: `${loaderData ? `Pudełko ${loaderData.id}` : "Pudełko"} · Freezly` },
];

export const loader = ({ request, params }: Route.LoaderArgs) => loadBoxDetail(request, params.id, "/boxes");
export const action = ({ request, params }: Route.ActionArgs) => boxAction(request, params.id, "/boxes");

/** The box beside the list on desktop; on phones it replaces the list (see .has-detail in app.css). */
export default function BoxesDetail({ loaderData }: Route.ComponentProps) {
  const params = new URLSearchParams(useLocation().search);
  params.delete("confirm");
  const closeTo = `/boxes${params.size ? `?${params}` : ""}`;

  return (
    <aside className="detail" aria-label={`Pudełko ${loaderData.id}`}>
      <div className="detail-h">
        <span>Pudełko</span>
        <Link to={closeTo} className="iconbtn" aria-label="Zamknij panel" preventScrollReset>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      </div>
      <div className="detail-body">
        <BoxDetail box={loaderData} />
      </div>
    </aside>
  );
}
