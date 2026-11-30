import { env } from "cloudflare:workers";
import { isRouteErrorResponse, Links, Meta, Outlet, redirect, Scripts, ScrollRestoration } from "react-router";

import type { Route } from "./+types/root";
import { hasValidSession } from "./lib/session.server";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/sora/500.css";
import "@fontsource/sora/600.css";
import "@fontsource/sora/700.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "./app.css";

const PUBLIC_PATHS = new Set(["/login"]);

/** Owner-only gate for every route: all routes are children of root, so nothing can opt out by accident. */
const requireSession: Route.MiddlewareFunction = async ({ request }) => {
  const url = new URL(request.url);
  // Client-side navigations and form posts arrive as single-fetch requests: "/x.data", "/_root.data" for "/".
  let path = url.pathname;
  if (path.endsWith(".data")) path = path === "/_root.data" ? "/" : path.slice(0, -".data".length);
  url.searchParams.delete("_routes");

  if (PUBLIC_PATHS.has(path)) return;
  if (await hasValidSession(request, env.APP_SECRET)) return;
  throw redirect(`/login?next=${encodeURIComponent(path + url.search)}`);
};

export const middleware: Route.MiddlewareFunction[] = [requireSession];

export const meta: Route.MetaFunction = () => [
  { title: "Freezly" },
  { name: "robots", content: "noindex, nofollow" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Coś poszło nie tak";
  let details = "Wystąpił nieoczekiwany błąd. Odśwież stronę.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "Nie ma takiej strony" : `Błąd ${error.status}`;
    details = error.status === 404 ? "Sprawdź adres albo wróć do zamrażarki." : error.statusText || details;
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="error-page">
      <h1>{message}</h1>
      <p>{details}</p>
      <a href="/">Wróć do zamrażarki</a>
      {stack && (
        <pre>
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
