# Design

## Context

See proposal.md for motivation and specs/box-registry/spec.md for behavior. Starting point from `bootstrap-app`:

- Routes live in `app/routes.ts`. Authenticated pages sit under `routes/layout.tsx` and export `handle: PageHandle` (static `title`, optional `back`) for the shell header. `/boxes` and `/boxes/print` are placeholders.
- D1 is bound as `env.DB`; `app/db/schema.ts` is empty and `migrations/` holds no SQL yet. Drizzle generates migrations and Wrangler applies them.
- Styling is plain CSS with tokens from the mockups (`app/styles/tokens.css`, `app/app.css`).
- Mockups (`design/mockups/index.html`): the Pudełka screen has per-size stats, a segmented filter and tiles grouped by size. "Dodaj pudełka" is a sheet with a size selector, a stepper and an ID preview. The scan screen has empty, nonexistent and retired states. On desktop, a box opens in a detail panel next to the list.

## Goals / Non-Goals

**Goals:**
- A `boxes` table that later changes extend (the `batch_id` column comes with `dishes-and-batches`) without reshaping it.
- One box-detail view reused by the sticker URL `/b/:id` and by the in-app list.
- Every flow works through plain form submissions. JavaScript only improves it (live ID preview, stepper, confirm sheet).

**Non-Goals:**
- Filled boxes, batches, takeouts: the "Pełne" filter exists but shows nothing until `dishes-and-batches`.
- "Print stickers after registering" from the mockup's add sheet: arrives with `qr-label-printing`.
- Deleting boxes: never (stickers and history must stay valid).

## Decisions

### 1. Table shape: text ID as primary key, size and number kept separately
```
boxes
  id          TEXT PRIMARY KEY          -- "M6"; what stickers and future FKs use
  size        TEXT NOT NULL CHECK (size IN ('S','M','L'))
  number      INTEGER NOT NULL          -- 6; for numeric ordering and the next ID
  created_at  INTEGER NOT NULL          -- unix ms
  retired_at  INTEGER NULL              -- set = retired
  UNIQUE (size, number)
```
The ID is stored even though it is derivable, because it is the stable public key: URLs, stickers, and later `batches`/`takeouts` foreign keys all use it. `number` exists so ordering is numeric (M2, M9, M10) and the next ID is `MAX(number) + 1`. Boxes are never deleted, so `MAX` over all rows, retired included, guarantees IDs are never reused. "Empty" means no batch; until `dishes-and-batches` adds `batch_id`, every non-retired box is empty.

Alternatives: an integer surrogate key with the ID as a unique column (one more join key for no benefit); deriving the next number from the highest existing ID string (lexicographic pitfalls).

### 2. Registration in one D1 batch
The action validates size (S/M/L) and count (1–24), reads `MAX(number)` for the size, builds the rows and inserts them in one `db.batch`, which D1 runs as a transaction. A double submit that races on the same numbers fails on `UNIQUE (size, number)` instead of creating duplicates, and the owner sees "Spróbuj ponownie". Pure helpers in `app/lib/boxes.ts` (ID parsing and formatting, next IDs, range label, input validation) carry the logic and are unit-tested.

The upper bound of 24 matches one A4 label sheet and bounds the batch size.

### 3. Routes and the list/detail layout
```
/boxes            list (loader: boxes + counts; ?state=all|empty|full)
  /boxes/new      child: registration sheet over the list (action: create)
  /boxes/:id      child: box detail beside the list (action: retire/restore)
/b/:id            standalone box page for QR scans (same detail component and action)
```
- The list renders an `<Outlet />`. With a child active it gets a `has-detail` / `has-sheet` class. CSS shows list and detail side by side above 760 px. On phones it shows only the detail as a full page, with the back arrow to `/boxes`. The server sends the same markup to every device, and links never depend on screen width.
- `/boxes/new` is a route rather than a client-only dialog, so it works without JavaScript and survives reload. Closing it is a link back to `/boxes` that keeps the filter.
- `/b/:id` is its own layout child, so a scan shows only the box. Its back arrow goes to `/` (the freezer).
- Static segments rank above `:id`, so `/boxes/new` and `/boxes/print` never hit the detail route. Neither "new" nor "print" is a valid box ID anyway.
- Retire and restore are one action in `app/lib/box-actions.server.ts`, keyed by a hidden `intent` field and exported by both `/boxes/:id` and `/b/:id`.

Alternative: selecting with `?box=M6` on `/boxes`. Rejected because the detail would not have its own URL and the code would be two components for one view.

### 4. Lookup, normalization and 404
The `/b/:id` loader upper-cases the parameter. If the URL differed only in case, it redirects to the canonical `/b/M6`. An ID that is malformed (not `[SML]\d+`) or not found renders the "nie istnieje" state with HTTP 404 through `data(…, { status: 404 })`. This keeps the shell and navigation, unlike throwing to the error boundary.

### 5. Dynamic page titles
`PageHandle.title` becomes `string | ((data) => string)`, so box pages read "Pudełko M6". The layout resolves the title from the deepest match that has one, passing that match's loader data. On desktop, where the list stays visible beside the detail, the header shows the section title ("Pudełka") instead; both are rendered and CSS picks one per breakpoint.

### 6. Confirmation for retire
The retire button is a link to `?confirm=retire`, which opens a confirm sheet (same Sheet component as registration). Keeping the step in the URL instead of component state makes it work without JavaScript, like the registration sheet. Its "Wycofaj" button submits `intent=retire`, and "Anuluj" links back without the parameter. Restore needs no confirmation because it is harmless and reversible. Retiring is allowed only for empty boxes. All boxes are empty in this change, and `dishes-and-batches` adds the guard for full ones.

### 7. UI pieces ported from the mockups
`BoxTag` (sticker-like monospace ID), `BoxTile`, `Segmented` (filter as links, so it works without JS and keeps the state in the URL), `Stepper` (buttons adjusting a number input, which still works as a plain input without JS), `Sheet` (bottom sheet on phones, centered modal on desktop). Each lives in `app/components/` with its styles in `app.css`. Copy and labels follow the mockups.

### 8. Testing
- Vitest unit tests for `app/lib/boxes.ts`: ID parse/format, next IDs after gaps and retired boxes, range labels, validation bounds.
- Behavior against D1 is checked on the dev server: curl for status codes and redirects, screenshots at 390 px and 1280 px in both themes. Integration tests with `@cloudflare/vitest-pool-workers` are deferred until there is more data logic (see Risks).

## Resolved During Implementation

- **Batch shape.** D1 allows at most 100 bound parameters per query, and 24 rows × 5 columns exceeds that. So registration sends one INSERT per box inside `db.batch`, never one multi-row INSERT.
- **Confirmation messages.** "Dodano pudełka M9–M14." and the retire/restore confirmations travel across the redirect in a 60-second cookie (`app/lib/flash.server.ts`). The layout loader reads and clears it, and a toast shows it. A query parameter would show the message again on reload.
- **Redirect targets.** With JavaScript, actions and loaders receive `<path>.data?_routes=…`. Redirects are therefore built from the route base and the box ID (`pageQuery`), never from `request.url`.
- **Empty Pudełka.** With no boxes at all, the page shows only the "add the first boxes" card. The action bar and the "Wybierz pudełko" panel are hidden.

## Risks / Trade-offs

- [No automated tests against D1 yet] → Keep SQL in a small `app/lib/boxes.server.ts` with thin queries, and the logic in pure tested helpers. Revisit `vitest-pool-workers` in `dishes-and-batches`, where queries get relational.
- [Phone layout hides the list when a detail is open] → Intended (mockup behaviour). The back arrow and the Pudełka tab both return to the list.
- ["Pełne" filter always empty in this change] → Show "Brak pełnych pudełek" so it does not look broken. It fills in with the next change.
- [Migration must reach production before the code] → The deploy task runs `db:migrate:remote` first. The migration only adds a table, so old code keeps working if the order slips.

## Migration Plan

1. `npm run db:generate` creates `migrations/0000_*.sql` for `boxes`, which is committed.
2. `npm run db:migrate:local` for development, `npm run db:migrate:remote` before `npm run deploy`.
3. Rollback: `wrangler rollback` restores the previous Worker. The extra table is harmless to it.
