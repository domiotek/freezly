# Design

## Context

See proposal.md for motivation and the specs for behavior (`dish-catalog`, `freezer-inventory`, and the `box-registry` delta). Starting point after `box-registry`:

- **Boxes:** the `boxes` table holds text IDs, and nothing references it yet. Box logic lives in `app/lib/boxes.ts` (pure), `boxes.server.ts` (queries) and `box-actions.server.ts` (shared loader and action of `/boxes/:id` and `/b/:id`). `BoxDetail` renders the empty, retired and missing states.
- **Pudełka layout:** list and detail use a nested route. CSS puts them side by side above 760 px and shows only the detail on phones (`has-detail`). Confirmations are URL steps (`?confirm=retire`) rendered in `Sheet`. One-time messages travel in the flash cookie. Redirects are built from the route with `pageQuery`, never from `request.url`.
- **Mockups:** `design/mockups/index.html` defines:
  - the Zamrażarka cards (status pill, progress bar, box chips);
  - the Napełnij form (dish picker with search and an inline new dish, date, box grid);
  - the Dania list and dish page (stats, batches, takeout history);
  - the full-box page and the take-out sheet;
  - the shelf-life choices (1, 2, 3, 4, 6 and 12 months, or none);
  - the "soon" threshold of 14 days.

## Goals / Non-Goals

**Goals:**
- Every write is one D1 batch (a transaction), so a fill or a takeout is never half-applied.
- Date logic is pure, tested code that uses the owner's calendar (Europe/Warsaw). The server and the UI agree on what "today" is.
- One list-and-detail pattern for Zamrażarka, Dania and Pudełka instead of three hand-made copies.
- Every flow still works with plain form posts. JavaScript only improves it (live dish search, new-dish toggle, selection counter).

**Non-Goals:**
- Editing or deleting batches and takeouts, and choosing a takeout date (see proposal, Out of scope).
- Server-side search or pagination. A personal freezer holds tens of dishes and boxes, so filtering in memory is fine.

## Decisions

### 1. Data model
```
dishes
  id               INTEGER PRIMARY KEY
  name             TEXT NOT NULL            -- as typed (trimmed)
  name_key         TEXT NOT NULL            -- trimmed + lower-cased with the pl locale
  shelf_life_days  INTEGER NULL             -- NULL = "bez terminu"; 30/60/90/120/180/365
  notes            TEXT NOT NULL DEFAULT ''
  created_at       INTEGER NOT NULL         -- unix ms
  archived_at      INTEGER NULL
  UNIQUE INDEX dishes_active_name ON (name_key) WHERE archived_at IS NULL

batches
  id          INTEGER PRIMARY KEY
  dish_id     INTEGER NOT NULL REFERENCES dishes(id)
  frozen_on   TEXT NOT NULL                 -- calendar date 'YYYY-MM-DD'
  notes       TEXT NOT NULL DEFAULT ''
  created_at  INTEGER NOT NULL
  INDEX (dish_id)

boxes  (+ column)
  batch_id    INTEGER NULL REFERENCES batches(id)   -- NULL = empty
  INDEX (batch_id)

takeouts
  id          INTEGER PRIMARY KEY
  box_id      TEXT NOT NULL REFERENCES boxes(id)
  batch_id    INTEGER NOT NULL REFERENCES batches(id)
  taken_on    TEXT NOT NULL                 -- calendar date
  created_at  INTEGER NOT NULL
  INDEX (batch_id)
```
- **Calendar dates as `TEXT`.** The freeze date and the takeout date are calendar days, not instants. Storing `YYYY-MM-DD` avoids drifting a day across time zones and sorts correctly as text.
- **Name uniqueness through `name_key`.** SQLite's `lower()` only folds ASCII, so "Łazanki" and "łazanki" would differ. The app computes `name_key` with `toLocaleLowerCase("pl")`. A partial unique index enforces "no two active dishes with the same name" and leaves archived ones free. Restoring an archived dish onto a taken name fails on that index, and the app reports it.
- **Taken-out boxes are counted from `takeouts`.** The number of boxes a batch was frozen in is the boxes still holding it plus its takeouts, so no column is stored for it.

Alternative: a dish ID as a text slug in URLs. Rejected because renaming a dish would change its URL.

### 2. Migration that only adds
One generated migration (`0001_*`). It creates the three tables and adds `boxes.batch_id`. drizzle-kit can rebuild a SQLite table when adding a column with a foreign key, and a rebuild of `boxes` on D1 risks data and foreign-key trouble. The generated SQL is therefore checked. If it rebuilds the table, it is edited to `ALTER TABLE boxes ADD COLUMN batch_id INTEGER REFERENCES batches(id)`, which SQLite allows for a nullable column. Since the migration only adds, the code from `box-registry` keeps working while it is applied.

### 3. Dates in one pure module
`app/lib/dates.ts` provides:
- `todayIn(now, "Europe/Warsaw")`, via `Intl.DateTimeFormat("en-CA", { timeZone })`;
- date-only arithmetic in UTC (`addDays`, `daysBetween`);
- Polish formatting ("12 lis", "12 lis 2026").

`app/lib/use-by.ts` computes:
- the "use by" date (`frozen_on + shelf_life_days`);
- the status (`expired` < 0 days left ≤ `soon` ≤ 14 < `ok`; `none` without a shelf life);
- the share of shelf life used, for the progress bar.

Loaders compute status on the server with the server's "today" and send it ready to render. Status is never stored. Both modules have Vitest tests for the dates in the spec scenarios, month ends and leap years, and the 14-day and 0-day edges.

### 4. Routes: one list-and-detail pattern
```
/              Zamrażarka (path "" with children)
  /b/:id         box page (QR URL unchanged), beside the overview on desktop
/fill          Napełnij (?box=M6 preselects)
/dishes        Dania list (?q= search, ?archived=1)
  /dishes/new    new-dish sheet over the list
  /dishes/:id    dish page, beside the list on desktop
    /dishes/:id/edit   edit sheet over the dish page
/boxes, /boxes/new, /boxes/:id   as before
```
- **`/b/:id` moves under Zamrażarka.** The freezer route becomes a pathless-index parent (`route("", …, [route("b/:id", …)])`), so a scanned sticker on desktop shows the box beside the overview, as in the mockup. On phones the box page is full screen as before. Freezer chips link to `/b/<id>`.
- **Shared scaffold.** The list-and-detail markup and its `has-detail` CSS move out of `boxes.tsx` into a `SplitView` component (list, detail outlet, "Wybierz …" placeholder) used by all three sections. The `.boxes-layout` CSS becomes `.split`.
- **Sidebar.** "Zamrażarka" is marked current on `/b/:id`, because the box opens inside that section.

Alternative: freezer chips open `/boxes/<id>`. Rejected because it jumps to another section and loses the overview.

### 5. Filling in one batch with explicit IDs
The `/fill` action:
1. Parses the form into `{ dish: { id } | { new: { name, shelfLifeDays } }, frozenOn, notes, boxIds }` and validates it with pure helpers: date format, not after today, box ID syntax, at least one box, shelf life in the allowed set, and a name.
2. Reads the referenced boxes and the dish to check the rules that need data: boxes exist, are empty and are not retired; the dish is active; a new name is free.
3. Writes everything in one `db.batch`, with IDs computed before the batch (`MAX(id) + 1` for dishes and batches):
   - an optional `INSERT dishes`;
   - `INSERT batches`;
   - `UPDATE boxes SET batch_id = ? WHERE id IN (…) AND batch_id IS NULL AND retired_at IS NULL`.

   Explicit IDs let the batch reference the new rows without relying on `last_insert_rowid()` across statements. A concurrent write hits the primary key or the unique name index, and the owner sees "Spróbuj ponownie".
4. Redirects to `/` with the flash message "Zamrożono: Gulasz wołowy, 3 pudełka."

Form shape without JavaScript:
- **Dish:** radio inputs named `dish`, with a last option "Nowe danie" whose name and shelf-life fields are always rendered. JavaScript hides those fields until that option is chosen.
- **Boxes:** checkboxes named `box`.
- **Search:** filters the radio list on the client only.

### 6. Take-out and the retire guard as conditional statements
Take-out (`intent=take`, confirmed through `?confirm=take`) runs one `db.batch`:
```
INSERT INTO takeouts (box_id, batch_id, taken_on, created_at)
  SELECT id, batch_id, :today, :now FROM boxes WHERE id = :id AND batch_id IS NOT NULL;
UPDATE boxes SET batch_id = NULL WHERE id = :id AND batch_id IS NOT NULL;
```
The `WHERE` makes a repeated or stale take-out a no-op, with no takeout recorded. Retire gains `AND batch_id IS NULL`. The box page hides the retire link for full boxes, and the action reports "Najpierw wyjmij pudełko" if it changed nothing. The take-out and retire actions stay in `box-actions.server.ts`, keyed by `intent`.

### 7. Read models
- **`getBoxDetail(id)`**: box, then batch and dish (left join), and the batch's other full boxes. It returns the `full` variant of `BoxDetailData`, with dish `{ id, name }`, `frozenOn`, `notes`, `useBy`, `status`, `ageDays` and `siblings`.
- **`listBoxes()`**: joins the batch and dish, so tiles show the dish and status, and the per-size "empty" count is real.
- **`freezerOverview(today)`**: every full box with its batch and dish, grouped by batch in memory and sorted by a pure `sortByUseBy`. Undated batches go last; ties are broken by freeze date.
- **`dishPage(id)`**: the dish, its batches, the boxes holding them and its takeouts, in a few small queries. A pure `dishHistory` aggregates batch rows, counts and the average days frozen, and is unit-tested.
- **`listDishes()`**: dishes with their last freeze date and boxes in the freezer, in one grouped query.

### 8. UI pieces from the mockups
New components:
- `StatusPill`, `UseByBar` and `BatchCard` (freezer card);
- `DishPicker` (search, radio list, inline new dish);
- `BoxPicker` (check grid by size, used by Napełnij and later by printing);
- `Facts`, a definition list.

The take-out sheet reuses `Sheet`. `BoxTile` gains a full variant (dish name and status dot). Copy follows the mockups, including shelf-life labels and the "Zamroź w N pudełkach" pluralization.

### 9. Testing
- **Vitest unit tests:** dates, use-by, fill validation, dish name keys, `dishHistory` and `sortByUseBy`.
- **D1 integration tests:** `@cloudflare/vitest-pool-workers` is tried for the fill, take-out and retire-guard queries, timeboxed. If it does not support the pinned Vitest 5, it is not adopted, the reason goes to Resolved During Implementation, and these paths are checked with curl on the dev server as in `box-registry`.
- **Screenshots** at 390 px and 1280 px in both themes, for every new screen.

## Resolved During Implementation

- **No D1 integration tests yet.** `@cloudflare/vitest-pool-workers` 0.23.0, the latest as of 2026-11-30, requires Vitest ^4.1, while the project pins Vitest 5.1.2. Downgrading the test runner for this one integration is not worth it. Fill, take-out and the retire guard are checked with curl on the dev server. Revisit once the pool supports Vitest 5.
- **Migration.** drizzle-kit generated `ALTER TABLE boxes ADD batch_id … REFERENCES batches(id)` without rebuilding the table, so no hand edit was needed. Existing local boxes survived the migration.
- **Month names.** Short month names come from a fixed list in `dates.ts`, not from `Intl` locale data, so output does not depend on the runtime's ICU data.

## Risks / Trade-offs

- **[Polish date formatting depends on the Workers `Intl` data]** → Verify "12 lis 2026" in the dev server and production. If locale data is missing, fall back to month names stored in `dates.ts`.
- **[Race between the fill checks and the write]** → One owner, and the `WHERE` guards in the batch keep a box from being refilled. A box that changed between the check and the write is skipped rather than overwritten. The action compares the changed rows with the selected count and reports a mismatch.
- **[The migration might rebuild `boxes`]** → Decision 2: inspect the SQL and hand-edit it to `ADD COLUMN` if needed. Apply it locally on a copy holding real-looking data first.
- **[Moving `/b/:id` under Zamrażarka]** → The URL and its behavior stay the same. The curl checks from `box-registry` (canonical redirect, 404, login return) are rerun.
- **[A changed shelf life silently moves "use by" dates]** → Intended by the spec. The dish edit sheet says that the change applies to frozen batches too.

## Migration Plan

1. `npm run db:generate`, then inspect `migrations/0001_*.sql` (Decision 2) and commit it.
2. `npm run db:migrate:local` for development. Before deploying, run `npm run db:migrate:remote`, then `npm run deploy`.
3. Rollback: `wrangler rollback` to the `box-registry` Worker, which ignores the new tables and column. Data written meanwhile stays and is picked up again on the next deploy.

## Open Questions

- Should the overview later group full boxes by dish rather than by batch? The batch grouping follows the mockup, and a change would only affect the read model.
