# Tasks

## 1. Scaffold and tooling

- [ ] 1.1 Scaffold the app with `npm create cloudflare@latest -- --framework=react-router` into the repo root (keeping `openspec/`, `design/`, `.claude/`), pin exact dependency versions, and verify `npm run dev` serves the template page on localhost
- [ ] 1.2 Add `.gitignore` entries (`node_modules`, `.wrangler`, `.dev.vars`, build output) and verify `git status` shows no generated or secret files
- [ ] 1.3 Add Vitest with an `npm test` script and verify it runs (zero tests passes)
- [ ] 1.4 Create `CLAUDE.md` with stack summary, commands (dev, test, deploy, migrations) and the "data changes only in actions" rule; verify every listed command runs as written

## 2. D1 and Drizzle

- [ ] 2.1 Create the D1 database (`wrangler d1 create freezly`, requires the owner's `wrangler login`), add the `DB` binding to `wrangler.jsonc`, and verify `wrangler d1 list` shows it
- [ ] 2.2 Add Drizzle (`drizzle-orm`, `drizzle-kit`), `app/db/schema.ts` (empty), `app/db/client.server.ts`, `drizzle.config.ts` and `npm run db:generate` / `db:migrate:local` / `db:migrate:remote` scripts; verify `db:migrate:local` runs without error
- [ ] 2.3 Add the `/healthz` route running `SELECT 1` and verify it returns `ok` in `wrangler dev` (with a session, after group 3)

## 3. Access control

- [ ] 3.1 Implement `app/lib/session.server.ts`: token sign/verify with the derived HMAC key and 365-day expiry, cookie set/clear headers (Secure only on HTTPS), constant-time secret compare and safe `next` handling; verify unit tests cover valid, expired, tampered, rotated-secret, wrong/empty secret and the foreign-`next` cases from the access-control spec
- [ ] 3.2 Implement the gate in `workers/app.ts` (everything except `/login` requires a valid cookie; otherwise `302 /login?next=…`) and verify with `wrangler dev`: `/`, `/pudelka` and a POST without a cookie redirect to login, while a static asset loads
- [ ] 3.3 Build the login route (form, POST verifies secret, sets cookie, redirects to safe `next` or `/`, shows an error on a wrong secret) and verify: opening `/b/M2` while logged out, then logging in, lands on `/b/M2` (404 page is fine for now)
- [ ] 3.4 Build the logout route (POST only, clears cookie, redirects to `/login`) and verify that after logout `/` redirects to login
- [ ] 3.5 Add `<meta name="robots" content="noindex, nofollow">` plus an `X-Robots-Tag: noindex, nofollow` response header, and verify both appear on `/login` and `/`
- [ ] 3.6 Create `.dev.vars` with a generated local `APP_SECRET` and document secret generation and rotation in `CLAUDE.md`; verify that changing the secret in `.dev.vars` makes an existing session redirect to login

## 4. App shell

- [ ] 4.1 Port design tokens (light and dark palette, type scale) from `design/mockups/index.html` into `app/styles/tokens.css`, self-host Sora, Inter and JetBrains Mono via `@fontsource`, set `<html lang="pl">`; verify the login page matches the mockup in both color schemes
- [ ] 4.2 Build the authenticated layout with a bottom tab bar (≤ 760 px, Napełnij emphasized, Druk naklejek reachable from Pudełka) and a sidebar (> 760 px, five sections, logout control), marking the current section; verify at 390 px and 1280 px widths against the mockups
- [ ] 4.3 Add placeholder routes `/`, `/napelnij`, `/dania`, `/pudelka`, `/pudelka/druk` with Polish headings and verify that every navigation item opens its section and is marked current

## 5. Deploy and integration checks

- [ ] 5.1 Set the production secret (`wrangler secret put APP_SECRET` with a freshly generated value), run `db:migrate:remote` and `npm run deploy`; verify the workers.dev URL shows the login page over HTTPS
- [ ] 5.2 Smoke-test production on a phone: QR-style deep link survives login, the session persists after closing the browser, logout works, `/healthz` returns `ok`, dark mode follows the device; check the Worker's CPU time in the Cloudflare dashboard stays within the free limit
- [ ] 5.3 Attach the custom domain chosen by the owner (`routes` with `custom_domain: true` in `wrangler.jsonc`), redeploy, add the WAF rate-limiting rule on `POST /login`; verify the app loads on the custom domain and the rule appears in the dashboard

## Workflow follow-up

- Archive the change with `/openspec-archive-change` once all tasks are done, so `access-control` and `app-shell` move into `openspec/specs/`.
- Start the next change, `box-registry`.
