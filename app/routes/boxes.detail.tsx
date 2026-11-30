import { useLocation } from "react-router";

import { BoxDetail } from "~/components/box-detail";
import { DetailPanel } from "~/components/split-view";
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

/** The box beside the list on desktop; on phones it replaces the list. */
export default function BoxesDetail({ loaderData }: Route.ComponentProps) {
  const params = new URLSearchParams(useLocation().search);
  params.delete("confirm");
  const closeTo = `/boxes${params.size ? `?${params}` : ""}`;

  return (
    <DetailPanel kind="Pudełko" label={`Pudełko ${loaderData.id}`} closeTo={closeTo}>
      <BoxDetail box={loaderData} />
    </DetailPanel>
  );
}
