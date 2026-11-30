# Tasks

## 1. Label data

- [x] 1.1 Add `uqr` (exact version), and add `PUBLIC_URL = "https://freezly.omiotech.pl"` to `wrangler.jsonc` `vars`. Run `npm run cf-typegen`. Verify that `env.PUBLIC_URL` typechecks and that the dev server sees the value.
- [x] 1.2 Implement `app/lib/labels.server.ts`:
  - `labelUrl(id)` from `PUBLIC_URL`;
  - `qrSvg(text)`: `uqr` level M rendered to a single-path SVG with a quiet zone;
  - `paginate(ids, 24)`.

  Verify with unit tests: the URL for M6, version 3 / 29 modules for a box URL, deterministic SVG output, and page splits for 0, 24, 25 and 30 labels.

## 2. Druk naklejek

- [x] 2.1 Replace the `/boxes/print` placeholder:
  - a GET form with `BoxPicker` (`name="box"`) of boxes in use;
  - quick-select links (Wszystkie, Tylko S/M/L, Wyczyść);
  - auto-submit with `replace` when JavaScript runs, and a "Pokaż podgląd" button without it;
  - the loader ignores retired, unknown and malformed IDs and orders S, M, L, then numeric;
  - counts ("N naklejek, K arkusze");
  - the "nothing selected" and "no boxes yet" states.

  Verify "Selecting one size", "Reloading keeps the selection", "Retired or unknown boxes in the address", "Nothing selected" and "No boxes yet".
- [x] 2.2 Build `LabelSheet` (pages of 3 × 8 cells in `mm` with QR, ID, size name and "freezly"), the scaled on-screen preview, and the "Drukuj" button calling `window.print()` with the 100%-scale note. Verify "Counts": 30 selected gives 2 sheets in the preview.
- [x] 2.3 Add print CSS:
  - `@page { size: A4; margin: 0 }`;
  - 10 mm sheet padding;
  - the shell, form and preview frame hidden;
  - no scaling;
  - a page break between sheets.

  Verify by printing to PDF from headless Edge (CDP `Page.printToPDF` with `preferCSSPageSize`) for 30 labels. Expected: 2 A4 pages, only labels, nothing within 10 mm of the edge (measured on the rendered PDF page image), and cells about 63 × 35 mm.

## 3. Registration shortcut

- [x] 3.1 Add the "Potem przejdź do druku naklejek" checkbox, checked by default, to the `/boxes/new` sheet. When it is set, redirect to `/boxes/print?box=…` with the new IDs and keep the flash message. Verify the "Printing right after registering" scenario with and without JavaScript, and that unchecking still returns to `/boxes`.

## 4. Release

- [x] 4.1 Check screens against the mockup with screenshots at 390 px and 1280 px in light and dark (selection, preview, empty states), with no console errors. Run `npm test`, `npm run typecheck` and `npm run build`, and check that `uqr` is absent from `build/client`.
- [ ] 4.2 Deploy (`npm run deploy`). Measure the `/boxes/print` CPU time for 24 labels with `npx wrangler tail` or the dashboard; it should stay well under the free-plan limit. Verify on https://freezly.omiotech.pl that the owner prints one sheet on the home printer at 100%, and that a phone scans a label and opens its `/b/<id>` page.
- [x] 4.3 Note in `CLAUDE.md` that QR codes use `PUBLIC_URL` (never the request host) and where the label code and print CSS live. Verify that the file reads correctly.

## Workflow follow-up

- Archive the change with `/openspec-archive-change` after the owner has printed and scanned real labels.
