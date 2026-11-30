# Tasks

## 1. Data and domain logic

- [x] 1.1 Add the `boxes` table to `app/db/schema.ts` (text `id` PK, `size` with S/M/L check, `number`, `created_at`, `retired_at`, unique `size`+`number`), run `npm run db:generate` and `npm run db:migrate:local`; verify the generated SQL in `migrations/` matches design decision 1 and the local table exists (`npx wrangler d1 execute freezly --local --command "PRAGMA table_info(boxes)"`)
- [x] 1.2 Implement pure helpers in `app/lib/boxes.ts` (parse/normalize ID, format ID, next IDs from a max number, range label like "M9–M14", validate size and count 1–24, Polish size names); verify unit tests cover gaps, retired-box numbering, first box of a size, case-insensitive parsing, malformed IDs and count bounds
- [x] 1.3 Implement queries in `app/lib/boxes.server.ts` (list with per-size counts in numeric order, get by ID, register in one `db.batch`, retire, restore) and verify them on the dev server through the routes in group 3

## 2. Shared UI

- [x] 2.1 Port `BoxTag`, `BoxTile`, `Segmented`, `Stepper` and `Sheet` from the mockups into `app/components/` with their CSS; verify they render in both color schemes on a temporary route or on the first page that uses them
- [x] 2.2 Let `PageHandle.title` be a function of loader data and resolve it in `routes/layout.tsx`; verify existing pages keep their titles (typecheck plus the navigation check from bootstrap-app)

## 3. Pudełka section and box pages

- [x] 3.1 Build `/boxes` (list): per-size stats, `?state=all|empty|full` filter as links, tiles grouped by size in numeric order, retired IDs listed separately, an empty state with a call to add boxes, an "add boxes" button and the existing "Drukuj naklejki" link; verify the list, numeric order, filter persistence on reload and the "Brak pełnych pudełek" message
- [x] 3.2 Build `/boxes/new` as a sheet over the list: size selector, count stepper (1–24), live ID preview, server-side validation messages, create action redirecting to `/boxes` with a confirmation naming the created range; verify registering 6×M after M1–M8 yields M9–M14, that 0, 25 and an invalid size are rejected without changes, and that it works with JavaScript disabled
- [x] 3.3 Build the shared box detail (ID tag, size name, state, retire with confirm sheet, restore) with the retire/restore action in `app/lib/box-actions.server.ts`, and mount it at `/boxes/:id` (beside the list on desktop, full page with back arrow on phones); verify retire → listed as retired → restore → empty again, and that cancelling leaves the box unchanged
- [x] 3.4 Build `/b/:id`: canonical upper-case redirect, empty/retired states via the shared detail, "nie istnieje" state with status 404 for unknown and malformed IDs; verify `/b/M6`, `/b/m6` → `/b/M6`, `/b/X9` and `/b/M99` (404), and that a logged-out scan still returns to the box after login
- [x] 3.5 Check the section against the mockups with screenshots at 390 px and 1280 px in light and dark: list, add sheet, detail panel and the three box-page states

## 4. Release

- [x] 4.1 Run `npm test` and `npm run typecheck`, apply `npm run db:migrate:remote`, then `npm run deploy`; verify on https://freezly.omiotech.pl that registering, listing, retiring/restoring and `/b/<id>` work in production
- [x] 4.2 Note in `CLAUDE.md` where box logic lives (`app/lib/boxes.ts`, `boxes.server.ts`, `box-actions.server.ts`) and that box IDs are never reused or deleted; verify the file reads correctly

## Workflow follow-up

- Archive the change with `/openspec-archive-change` after the owner has tried it on the phone.
- Next change: `dishes-and-batches` (adds `batch_id` to `boxes`, the filled state and the "Pełne" filter content).
