import { BoxDetail } from "~/components/box-detail";
import { DetailPanel } from "~/components/split-view";
import { boxAction, loadBoxDetail, type BoxDetailData } from "~/lib/box-actions.server";

import type { Route } from "./+types/box-page";
import type { PageHandle } from "./layout";

/**
 * `/b/<id>`: the page a QR sticker opens. The URL format must keep working
 * forever. It lives under Zamrażarka: beside the overview on desktop, full
 * screen on phones.
 */
export const handle: PageHandle<BoxDetailData> = {
  title: (box) => (box.state === "missing" ? "Skan naklejki" : `Pudełko ${box.id}`),
  back: "/",
};

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: `${loaderData ? `Pudełko ${loaderData.id}` : "Pudełko"} · Freezly` },
];

export const loader = ({ request, params }: Route.LoaderArgs) => loadBoxDetail(request, params.id, "/b");
export const action = ({ request, params }: Route.ActionArgs) => boxAction(request, params.id, "/b");

export default function BoxPage({ loaderData }: Route.ComponentProps) {
  return (
    <DetailPanel kind="Pudełko" label={`Pudełko ${loaderData.id}`} closeTo="/">
      <BoxDetail box={loaderData} />
    </DetailPanel>
  );
}
