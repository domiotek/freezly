# Tasks

## 1. Data and pure logic

- [x] 1.1 Add `dishes`, `batches`, `takeouts` and `boxes.batch_id` with their indexes, including the partial unique index on `name_key`, to `app/db/schema.ts`. Run `npm run db:generate` and inspect the SQL. If it rebuilds `boxes`, hand-edit it to `ALTER TABLE … ADD COLUMN` (design decision 2). Then run `npm run db:migrate:local`. Verify: existing local boxes survive, and `PRAGMA table_info` / `PRAGMA index_list` show the new columns and indexes.
- [x] 1.2 Implement `app/lib/dates.ts` (today in Europe/Warsaw, add days, days between, Polish short and long formats) and `app/lib/use-by.ts` (use-by date, status with the 14-day threshold, share used, `sortByUseBy`). Verify with unit tests: the spec scenario (25 Aug, 10 Sep and 24 Nov with 90 days, on 30 Nov), the 0-day and 14-day edges, month ends, a leap year, a missing shelf life, and a time zone instant just before and after midnight in Warsaw.
- [x] 1.3 Implement the pure dish and fill helpers: name key, shelf-life choices with labels, `validateDish`, `validateFill` (dish id or new dish, date not after today, box ID list, at least one box) and `dishHistory` (batch rows, counts, average days frozen). Verify with unit tests for every invalid case in the specs and the "Dish with history" scenario numbers.
- [x] 1.4 Try `@cloudflare/vitest-pool-workers` with the pinned Vitest, timeboxed. If it works, add an integration project for D1 query tests. If not, record why in design.md under "Resolved During Implementation" and leave the setup unchanged. Verify: `npm test` still passes, and the decision is written down.

## 2. Queries and actions

- [x] 2.1 Implement `app/lib/dishes.server.ts`: list with last freeze date and boxes in the freezer, get, create, update, archive and restore. Map unique-index failures to a "name taken" error. Verify through the routes in group 4, or through integration tests if 1.4 adopted them.
- [x] 2.2 Implement `app/lib/freezer.server.ts`:
  - `fillBoxes`: one `db.batch` with explicit IDs and guarded `UPDATE`, comparing changed rows with the selected count;
  - `takeOut`: conditional `INSERT … SELECT` plus `UPDATE`;
  - `freezerOverview`.

  Verify that a stale take-out records nothing and a fill never overwrites a full box (integration tests or curl).
- [x] 2.3 Extend the box queries and shared box actions:
  - `getBoxDetail` returns the full variant (dish, batch, use-by, status, age, siblings);
  - `listBoxes` joins batch and dish, so the empty counts are real;
  - retire gets `batch_id IS NULL` and reports "Najpierw wyjmij pudełko";
  - new `intent=take` with the `?confirm=take` step.

  Verify with curl: retiring a full box changes nothing, and take-out empties the box and adds a takeout row.

## 3. Shared UI

- [x] 3.1 Extract `SplitView` (list, detail outlet, placeholder text, `has-detail`) from `routes/boxes.tsx`, and rename the CSS to `.split`. Verify: Pudełka looks and behaves as before at 390 px and 1280 px (compare with the box-registry screenshots).
- [x] 3.2 Port `StatusPill`, `UseByBar`, `BatchCard`, `Facts`, `DishPicker` and `BoxPicker` from the mockups, with their CSS, and add the full variant of `BoxTile`. Verify that they render in both color schemes on the first screens that use them (group 4).

## 4. Screens

- [x] 4.1 Dania `/dishes`:
  - search via `?q=` (live with JavaScript);
  - alphabetical order with the pl collation;
  - rows with shelf life, last frozen date and the count in the freezer;
  - the archived list via `?archived=1`;
  - the empty state;
  - the `/dishes/new` sheet with validation.

  Verify the "Searching", "No dishes yet", "Creating a dish" and "Duplicate or empty name" scenarios, with and without JavaScript.
- [x] 4.2 Dish page `/dishes/:id`, beside the list on desktop and full page with a back arrow on phones:
  - stats, batches and takeout history;
  - archive and restore (with the "name taken" message);
  - the `/dishes/:id/edit` sheet, which warns that a shelf-life change applies to frozen batches;
  - 404 for unknown IDs.

  Verify the "Dish with history", "Dish never frozen", "Unknown dish", "Changing the shelf life", archive and restore scenarios.
- [x] 4.3 Napełnij `/fill`:
  - the `DishPicker` with inline new dish;
  - the date input (default today in Warsaw, max today);
  - optional batch notes;
  - the `BoxPicker` of empty boxes with `?box=` preselection;
  - a submit label with the box count;
  - server errors;
  - a redirect to `/` with the flash message.

  Verify "Filling three boxes", "New dish while filling", every case of "Invalid fill" and "Filling from an empty box's page", with and without JavaScript.
- [x] 4.4 Zamrażarka `/` as a parent route with `/b/:id` moved under it:
  - stats and batch cards sorted by "use by";
  - expired cards marked;
  - chips linking to `/b/<id>`;
  - the empty state;
  - the box beside the overview on desktop;
  - "Zamrażarka" marked in the sidebar on `/b/:id`.

  Verify "Order and counts" and "Empty freezer". Rerun the box-registry curl checks for `/b/m6` → `/b/M6`, `/b/X9` 404 and the login return.
- [x] 4.5 Box page full state and take-out, in `BoxDetail`:
  - dish link, pill, bar and facts;
  - siblings or "To ostatnie pudełko z tej partii";
  - the "Wyjmij z zamrażarki" confirm sheet;
  - a "Napełnij" link to `/fill?box=<id>` for empty boxes;
  - retire hidden for full boxes.

  Pudełka tiles show the dish and status, and the "Pełne" filter returns full boxes. Verify "Full box", "Last box of a batch", "Taking out the last box of a batch", "Cancelling", "Taking out an empty box", "Full box cannot be retired", "Full box in the list" and "Showing only full boxes".
- [x] 4.6 Compare against the mockups with screenshots at 390 px and 1280 px in light and dark: Zamrażarka (with and without a box open), Napełnij, Dania, the dish page, the new and edit dish sheets, the full-box page, the take-out sheet, and Pudełka with full tiles. Verify that no console errors occur during the hydrated flows.

## 5. Release

- [x] 5.1 Run `npm test`, `npm run typecheck` and `npm run build`, and check that no server code reaches `build/client`. Then run `npm run db:migrate:remote` and `npm run deploy`. Verify on https://freezly.omiotech.pl that `/b/<id>` still redirects to login when logged out. The owner confirms create dish → fill → overview → take out → dish history on the phone.
- [x] 5.2 Update `CLAUDE.md` with where the dish, freezer and date logic lives, that "use by" is computed and never stored, and that dates are calendar strings in Europe/Warsaw. Verify that the file reads correctly.

## Workflow follow-up

- Archive the change with `/openspec-archive-change` after the owner has tried it on the phone.
- Next change: `qr-label-printing` (`/boxes/print` with `BoxPicker`, an A4 3×8 sheet, QR codes for `https://freezly.omiotech.pl/b/<id>`).
