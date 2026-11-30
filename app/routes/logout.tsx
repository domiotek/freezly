import { redirect } from "react-router";

import type { Route } from "./+types/logout";
import { clearSessionCookieHeader } from "~/lib/session.server";

/** Logout is POST-only so a link or prefetch elsewhere cannot log the owner out. */
export function loader() {
  return redirect("/");
}

export function action({ request }: Route.ActionArgs) {
  return redirect("/login", { headers: { "Set-Cookie": clearSessionCookieHeader(request) } });
}
