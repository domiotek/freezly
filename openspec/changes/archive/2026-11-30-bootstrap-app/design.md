# Design

## Context

Empty repository; see proposal.md for motivation. Constraints that shape every decision below:

- Cloudflare Workers free plan: 3 MB compressed Worker bundle, about 10 ms CPU per request, D1 free quotas (5 GB, 5M rows read and 100k rows written per day). Freezly's load is a few dozen requests a day, so only bundle size and CPU per request matter.
- One user, mostly on a phone that opens printed QR links (`/b/<id>`) from the camera app. The first page a scan opens must render quickly and must not lose the target URL when the device has no session.
- UI follows the approved mockups in `design/mockups/index.html` (published at https://claude.ai/artifact/SvkdD9qJSBy6XVadiYBv8q): cool "frost" palette, Sora / Inter / JetBrains Mono, phone tab bar, desktop sidebar with a list + detail layout.

## Goals / Non-Goals

**Goals:**
- A codebase layout and conventions that later changes extend without restructuring.
- An auth gate that cannot be bypassed by a forgotten check in a new route.
- Zero per-request database work for authentication.
- A migration workflow that works the same locally and against remote D1.

**Non-Goals:**
- Domain tables and screens (owned by `box-registry`, `dishes-and-batches`, `qr-label-printing`).
- CI/CD, preview environments, error-tracking services.
- Per-device session management or revocation of a single device.

## Decisions

### 1. React Router v8 (framework mode) on Workers, from Cloudflare's official template
Scaffold with `npm create cloudflare@latest -- --framework=react-router`, which wires `@cloudflare/vite-plugin`, a Worker entry and Workers Static Assets. Loaders and actions map directly onto a form-driven CRUD, pages are server-rendered (fast first paint after a QR scan) and forms work before JavaScript loads.

Alternatives: Next.js via OpenNext (extra adapter layer, bundle close to the 3 MB limit); SvelteKit (lighter, but nothing gained over RR7 for this app); Hono + JSX (smallest, but forms, navigation and interactive pickers would be hand-built).

### 2. Auth gate as middleware on the root route, not per route
`app/root.tsx` exports a server middleware that runs before every loader and action. Every route is a child of root, so every future route is protected by default and cannot forget the check. Unless the (normalized) path is `/login`, the middleware verifies the session cookie and otherwise throws `redirect("/login?next=<path+query>")`. A catch-all `*` route makes unknown URLs (for example `/b/M2` before its page exists) pass the gate before answering 404. Static assets are served by Workers Assets before the Worker runs, so they need no exemption. The Worker entry only adds the `X-Robots-Tag` header.

Client-side navigations and form posts arrive as single-fetch requests (`/x.data`, `/_root.data`). The middleware strips that suffix before checking the public path and building `next`, and React Router encodes the thrown redirect in a form its client understands.

Alternatives: the check in the Worker entry (first plan). Rejected during implementation: a plain `302` answering a `.data` request breaks client-side navigation, because the client receives HTML instead of an encoded redirect. A check in each loader was rejected because protection would depend on each new route opting in.

### 3. Stateless signed session cookie
- Token: `v1.<issuedAt>.<sig>`, where `issuedAt` is Unix seconds and `sig` is base64url HMAC-SHA-256 over `v1.<issuedAt>`.
- Signing key: HMAC key derived from `APP_SECRET` (SHA-256 of a fixed label plus the secret). Rotating `APP_SECRET` changes the key, so every old session fails verification (spec: rotating the secret ends all sessions).
- Verification: valid signature and `now - issuedAt <= 365 days`.
- Cookie: `freezly_session`, `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=31536000`, and `Secure` whenever the request is HTTPS (so local `http://localhost` dev still works).
- `SameSite=Lax`, not `Strict`: opening a QR link from the camera app is a top-level navigation that must carry the cookie, while Lax still blocks cross-site form POSTs. That covers CSRF for all actions.
- Verifying the cookie costs one HMAC in Web Crypto, microseconds of CPU, with no D1 read.

Alternative: a `sessions` table in D1. It would allow revoking a single device, but it adds a database read to every request. With one user, rotating the secret is enough.

### 4. Secret comparison and brute-force posture
The submitted secret and `APP_SECRET` are each hashed with SHA-256, and the two digests are compared with a constant-time byte loop. This is portable between Workers and Node for tests; Node's Web Crypto lacks `timingSafeEqual`. The secret is generated, not chosen: at least 32 random characters (`node -e "console.log(crypto.randomBytes(24).toString('base64url'))"`), which makes online guessing pointless. After the custom domain is live, the free plan's single WAF rate-limiting rule is set on `POST /login` as defense in depth. No lockout logic in code.

### 5. Safe return target
The `next` value is accepted only if it starts with `/` and its second character is neither `/` nor `\`. Anything else falls back to `/`. The value is carried through the login form as a hidden field.

### 6. Data access: D1 + Drizzle ORM, migrations from the schema
- Schema in TypeScript (`app/db/schema.ts`), with `drizzle-kit generate` writing SQL files into `migrations/`.
- `wrangler d1 migrations apply freezly --local | --remote` applies them, and D1 records which migrations have run.
- A per-request Drizzle instance comes from `context.cloudflare.env.DB` in loaders and actions.

Alternatives: raw SQL with hand-written migrations (no types, and the model has relations); Prisma (heavier runtime, and its D1 support goes through a driver adapter).

This change creates no domain tables. Only `/healthz` runs `SELECT 1` against D1, to prove the binding works locally and in production. For orientation, these are the tables later changes will add, with the change that owns each:

```
dishes                 id, name, shelf_life_days NULL, notes, archived, created_at  -> dishes-and-batches
batches                id, dish_id -> dishes, frozen_at, notes, created_at        -> dishes-and-batches
boxes                  id TEXT ("S1","M5","L3"), size S|M|L, batch_id NULL -> batches,
                       retired_at NULL, created_at                                -> box-registry (batch_id FK added later)
takeouts               id, box_id -> boxes, batch_id -> batches, taken_at         -> dishes-and-batches
"zjeść do" = batches.frozen_at + dishes.shelf_life_days, computed on read.
```

### 7. Routes and project layout
```
app/
  root.tsx              <html lang="pl">, meta robots noindex, theme CSS, fonts
  routes.ts             route config
  routes/
    login.tsx           GET form, POST verify secret -> set cookie -> redirect(next)
    logout.tsx          POST only: clear cookie -> redirect /login
    healthz.tsx         D1 SELECT 1 (behind the gate like everything else)
    layout.tsx          authenticated shell: tab bar / sidebar
    freezer.tsx  "/"            Zamrażarka (placeholder)
    fill.tsx     "/fill"        Napełnij (placeholder)
    dishes.tsx   "/dishes"      Dania (placeholder)
    boxes.tsx    "/boxes"       Pudełka (placeholder)
    print.tsx    "/boxes/print" Druk naklejek (placeholder)
  lib/session.server.ts sign / verify / cookie headers, secret compare, safe next
  db/schema.ts, db/client.server.ts
  styles/tokens.css     palette + type tokens ported from the mockups (light/dark)
  styles/app.css
workers/app.ts          fetch handler: React Router request handler + X-Robots-Tag header
migrations/             generated SQL
wrangler.jsonc          name, D1 binding DB, assets, compatibility date, (later) custom domain route
```
URL paths are English (`/fill`, `/dishes`, `/boxes`) while all visible text is Polish; `/b/:id` is reserved for `box-registry`.

### 8. Styling without a UI framework
Plain CSS with custom-property tokens copied from the mockups, so the visual design carries over exactly. The tab bar and sidebar swap with a CSS media query at 760 px, so the server renders the same markup and no JavaScript has to detect the viewport. Fonts are self-hosted with `@fontsource` packages, bundled as static assets: no third-party requests and no layout shift from a late font. No Tailwind or component library, which keeps the bundle and dependency count small.

### 9. Testing
Vitest unit tests for the pure security pieces: token sign/verify (valid, expired, tampered, signed under the old secret), safe `next` handling and secret comparison. Their scenarios mirror the access-control spec. The gate and pages are checked with a short manual smoke list against `wrangler dev` and production; see tasks.md.

## Risks / Trade-offs

- [SSR CPU time near the 10 ms free limit] → The pages are small and React's streaming render handles them in a few ms. Check the CPU time column in the Cloudflare dashboard after deploy, and if needed move heavy client-only parts (for example QR rendering in a later change) to the browser.
- [Stolen device keeps access for up to a year] → Rotate `APP_SECRET` with `wrangler secret put`, which logs out every device at once.
- [Secret leaks through a weak choice] → The secret is generated randomly (Decision 4), never typed up by hand.
- [Template and tooling churn: React Router, Vite plugin, Wrangler] → Pin exact versions in `package.json` and commit the lockfile.
- [Lax cookie and a GET that changes data] → Rule for all changes: data changes happen only in actions (POST), never in loaders.

## Migration Plan

1. Create the D1 database (`wrangler d1 create freezly`) and put its id into `wrangler.jsonc`.
2. Generate the secret, then `wrangler secret put APP_SECRET`. For local dev, put it into `.dev.vars`, which is gitignored.
3. `npm run deploy` to `freezly.<account>.workers.dev`, then run the smoke checks.
4. Add a custom-domain route (`freezly.<owner-domain>`) in `wrangler.jsonc`, redeploy, add the WAF rate-limit rule.
Rollback: `wrangler rollback` to the previous Worker version. There are no data migrations yet, so a rollback carries no data risk.

## Resolved During Implementation

- Production address: `https://freezly.omiotech.pl`. The `omiotech.pl` DNS zone was moved to Cloudflare, which is required because a plain CNAME from an external DNS provider to `workers.dev` does not route. The address is final, so QR stickers can encode it.
- `workers.dev` and Preview URLs are disabled, so the app has a single public address.
- workers.dev and custom domains also answer plain `http://`, so the Worker entry redirects any non-localhost `http` request to `https` (301) before React Router runs. This keeps the session cookie off unencrypted connections.
