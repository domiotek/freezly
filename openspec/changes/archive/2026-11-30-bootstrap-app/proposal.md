# Proposal

## Why

Freezly has no code yet. Before any box, dish or label feature can be built, there must be a deployable application on Cloudflare's free tier that only its owner can open. Building the foundation first, without domain features, settles the stack, the data access layer, the auth gate and the deploy path once, so every later change only adds behavior.

## What Changes

- New React Router v8 application running on Cloudflare Workers (SSR + static assets), set up for local development and one-command deploy.
- D1 database bound to the Worker, with Drizzle ORM and a migration workflow (generate locally, apply locally and remotely). No domain tables yet; each later change adds the tables it owns.
- Access gate: one owner secret, stored as a Worker secret, exchanged on a login page for a signed, long-lived httpOnly cookie. Every page and action except the login page requires a valid cookie.
- Deep links survive the gate: opening a protected URL (for example a scanned QR link `/b/M2`) without a session redirects to login and returns to the original URL after a successful login.
- Logout, and invalidation of all sessions by rotating the secret.
- Responsive app shell matching the approved mockups (`design/mockups/index.html`): bottom tab bar on phones, sidebar on desktop, with placeholder pages for Zamrażarka, Napełnij, Dania, Pudełka and Druk naklejek.
- Deployment to `*.workers.dev`, then to a subdomain of the owner's own domain.

Out of scope: boxes, dishes, batches, takeouts, QR scanning pages and label printing (later changes: `box-registry`, `dishes-and-batches`, `qr-label-printing`); CI/CD pipelines; multiple users or accounts.

## Capabilities

### New Capabilities
- `access-control`: who may use the app; owner login with the shared secret, session cookie lifetime and validation, protection of all routes, return to the requested URL after login, logout and session invalidation.
- `app-shell`: the authenticated application frame; primary navigation between the main sections and its responsive form on phone and desktop.

### Modified Capabilities
None (no existing specs).

## Impact

- New codebase at the repository root: React Router v8 app, Worker entry, `wrangler.jsonc`, Drizzle config and `migrations/` directory.
- New dependencies: `react-router`, `@react-router/dev`, `@cloudflare/vite-plugin`, `wrangler`, `drizzle-orm`, `drizzle-kit`, `vitest`.
- Cloudflare resources: one Worker, one D1 database, one Worker secret (`APP_SECRET`), later a custom domain route.
- All later changes build on this shell, its auth gate and its migration workflow.
