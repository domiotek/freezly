import { env } from "cloudflare:workers";
import { data, Form, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/login";
import { LogoMark } from "~/components/icons";
import { createSessionToken, hasValidSession, safeNext, secretMatches, sessionCookieHeader } from "~/lib/session.server";

export const meta: Route.MetaFunction = () => [
  { title: "Logowanie · Freezly" },
  { name: "robots", content: "noindex, nofollow" },
];

export async function loader({ request }: Route.LoaderArgs) {
  const next = new URL(request.url).searchParams.get("next");
  if (await hasValidSession(request, env.APP_SECRET)) throw redirect(safeNext(next));
  return { next: safeNext(next) };
}

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const next = safeNext(String(form.get("next") ?? ""));
  if (!(await secretMatches(String(form.get("secret") ?? ""), env.APP_SECRET))) {
    return data({ error: "Nieprawidłowe hasło dostępu." }, { status: 401 });
  }
  const token = await createSessionToken(env.APP_SECRET);
  return redirect(next, { headers: { "Set-Cookie": sessionCookieHeader(token, request) } });
}

export default function Login({ loaderData, actionData }: Route.ComponentProps) {
  const submitting = useNavigation().state === "submitting";
  return (
    <main className="login">
      <div className="brand">
        <LogoMark />
        <h1>Freezly</h1>
        <p>Twoja zamrażarka w pudełkach</p>
      </div>
      <Form method="post" className="login-form">
        <input type="hidden" name="next" value={loaderData.next} />
        <div className="field">
          <label htmlFor="secret">Hasło dostępu</label>
          <input
            className="input"
            id="secret"
            name="secret"
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            aria-invalid={actionData?.error ? true : undefined}
            aria-describedby={actionData?.error ? "secret-error" : undefined}
          />
          {actionData?.error && (
            <p className="form-error" id="secret-error" role="alert">
              {actionData.error}
            </p>
          )}
        </div>
        <button className="btn primary big" type="submit" disabled={submitting}>
          {submitting ? "Sprawdzam…" : "Wejdź"}
        </button>
      </Form>
      <p className="hint">To urządzenie zostanie zapamiętane na rok.</p>
    </main>
  );
}
