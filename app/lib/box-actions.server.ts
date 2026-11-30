/**
 * Loader and action shared by the two box-detail routes: `/boxes/:id` (beside
 * the list) and `/b/:id` (the QR sticker URL).
 */
import { data, redirect } from "react-router";

import { type BoxSize, parseBoxId } from "./boxes";
import { getBox, restoreBox, retireBox } from "./boxes.server";
import { flashCookieHeader } from "./flash.server";

export type BoxDetailData =
  | { state: "missing"; id: string }
  | { state: "empty" | "retired"; id: string; size: BoxSize };

/**
 * Redirects non-canonical IDs ("m6" -> "M6") to `<base>/<ID>`, keeping the
 * query string. Unknown or malformed IDs answer 404 with the "nie istnieje" state.
 */
export async function loadBoxDetail(request: Request, rawId: string, base: "/b" | "/boxes") {
  const parsed = parseBoxId(rawId);
  if (parsed && parsed.id !== rawId) {
    throw redirect(`${base}/${parsed.id}${pageQuery(request)}`);
  }
  const box = parsed ? await getBox(parsed.id) : null;
  if (!box) {
    const shown = rawId.trim().toUpperCase().slice(0, 16);
    return data<BoxDetailData>({ state: "missing", id: shown }, { status: 404 });
  }
  return data<BoxDetailData>({ state: box.retiredAt ? "retired" : "empty", id: box.id, size: box.size });
}

/** `intent=retire` or `intent=restore`, then back to the same page without the confirm step. */
export async function boxAction(request: Request, rawId: string, base: "/b" | "/boxes") {
  const form = await request.formData();
  const intent = form.get("intent");
  const box = await getBox(rawId);
  if (!box) throw data("Takie pudełko nie istnieje.", { status: 404 });

  let message: string;
  if (intent === "retire") {
    await retireBox(box.id);
    message = `Pudełko ${box.id} wycofane.`;
  } else if (intent === "restore") {
    await restoreBox(box.id);
    message = `Pudełko ${box.id} przywrócone.`;
  } else {
    throw data("Nieznana operacja.", { status: 400 });
  }

  return redirect(`${base}/${box.id}${pageQuery(request, "confirm")}`, {
    headers: { "Set-Cookie": flashCookieHeader(message, request) },
  });
}

/**
 * The page's query string ("?state=empty" or "") for building redirects.
 * Redirect targets come from the route, never from request.url: with
 * JavaScript the request goes to `<path>.data` and carries `_routes`.
 */
export function pageQuery(request: Request, ...drop: string[]): string {
  const query = new URL(request.url).searchParams;
  for (const name of ["_routes", ...drop]) query.delete(name);
  return query.size ? `?${query}` : "";
}
