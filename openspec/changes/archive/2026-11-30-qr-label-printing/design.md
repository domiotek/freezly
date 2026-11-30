# Design

## Context

See proposal.md for motivation and the specs (`label-printing`, `box-registry` delta) for behavior. Starting point:

- `/boxes/print` is a placeholder route under the app layout (`routes/print.tsx`, back link to `/boxes`).
- `BoxPicker` (`app/components/fill-ui.tsx`) already renders a check grid of boxes grouped by size. Its checked state is styled with `:has(:checked)`, so it works without JavaScript.
- `/boxes/new` registers boxes and redirects to `/boxes` with a flash message. The mockup's "Potem przejdź do druku naklejek" checkbox was left out on purpose.
- Mockup (`design/mockups/index.html`, print screen):
  - quick-select buttons (Wszystkie, Tylko S/M/L, Wyczyść);
  - the box grid;
  - a scaled paper preview of a 3 × 8 sheet;
  - a label with the QR on the left and the ID, size and "freezly" on the right;
  - a "Drukuj N naklejki" action.

  Its 70 × 37 mm label-stock size does not apply: the owner prints on plain paper from a home printer.
- Free plan: the Worker bundle should stay small, and the CPU per request is limited.

## Goals / Non-Goals

**Goals:**
- Labels come out at their intended physical size and stay scannable on any home printer printing at 100% scale.
- The QR content is fixed and independent of the host that served the page.
- The browser bundle does not grow; QR codes are rendered on the server as SVG.

**Non-Goals:**
- Support for commercial label stock or calibration offsets.
- A start position on a partially used sheet.
- A PDF endpoint. The browser's "Save as PDF" covers it.

## Decisions

### 1. Sheet geometry: plain A4, 10 mm safe margin, 3 × 8 grid
```
A4 210 × 297 mm, @page { size: A4; margin: 0 }
sheet padding 10 mm  -> printable area 190 × 277 mm
3 columns × 8 rows   -> cell 63.33 × 34.6 mm (cut lines 0.2 mm dashed, light grey)
cell: QR 26 × 26 mm (incl. 2-module quiet zone) | ID 9 mm mono bold, size, "freezly"
```
- **Why the 10 mm padding.** Home printers cannot print right to the edge; typical unprintable borders are 3–6 mm and larger at the bottom on some inkjets. The padding keeps everything printable.
- **Why `@page` margin 0.** Chromium then has no room for its own header and footer (URL, date) and leaves them out.
- **Why the grid stays 3 × 8.** It matches the mockup, and 24 labels per page is also the registration limit, so one registration fits one page.
- **Units.** Layout uses `mm` units only inside the print stylesheet and the sheet component.

Alternative: 70 × 37 mm with no margins (label stock). Rejected because a home printer would clip the outer labels on plain paper.

### 2. QR codes rendered on the server as SVG with `uqr`
- **Library.** `uqr` (MIT, no dependencies, ESM) encodes on the server. A small helper in `app/lib/labels.server.ts` turns its module matrix into one SVG `<path>`, one rectangle run per row, about 1–2 KB per code.
- **Error correction.** Level M, so a 32-character URL fits QR version 3 (29 × 29 modules). At 26 mm that gives about 0.8 mm per module, which phone cameras read comfortably.
- **No client code.** The encoder runs in a `.server` module, so nothing is added to the browser bundle.
- **CPU.** At most 24 codes per page view, plus preview duplicates rendered once and reused. Encoding a short string takes well under a millisecond. A task measures the loader's CPU time on the dev server and in production, to confirm it stays far below the free-plan limit.

Alternatives:
- Encoding in the browser: adds about 10–20 KB to the bundle and needs JavaScript before anything prints.
- A server-side PDF: heavy dependencies and CPU.

### 3. Fixed public origin
`PUBLIC_URL = "https://freezly.omiotech.pl"` goes in `wrangler.jsonc` `vars`, typed through `cf-typegen`. Label URLs are `${PUBLIC_URL}/b/${id}`. `request.url` is deliberately not used, so a page printed from `localhost` or a preview deployment never puts a dev URL on a sticker. `.dev.vars` does not override it.

### 4. Selection in the URL (`?box=M1&box=M2`)
- **Form shape.** The page is a GET form with `BoxPicker` checkboxes named `box`. The quick-select options are links: `?all=1` (normalized to explicit IDs), `?size=M`, and `/boxes/print` to clear.
- **Loader.**
  1. Parses the IDs with `parseBoxId`.
  2. Keeps only boxes in use.
  3. Orders them size S, M, L, then numeric.
  4. Returns the label data for the selection, including QR SVG strings.
- **With JavaScript,** a checkbox change submits the form with `replace` (no history spam). Without JavaScript, a "Pokaż podgląd" button submits it.
- Only GET is involved: selecting does not change data, so a loader is correct here.

### 5. One `LabelSheet` component for preview and print
`LabelSheet` renders pages of 24 cells in physical units (`mm`). The screen preview places it inside a scaled container (CSS `zoom` or `transform: scale` from width). `@media print` hides the shell, the form and the counters, removes the preview scaling, and adds `break-after: page` between pages. The "Drukuj" button calls `window.print()`. Without JavaScript, the page tells the owner to use the browser's print command.

The page also says to print at 100% scale ("Skala: 100% / Rzeczywisty rozmiar"), because "fit to page" would shrink the labels.

### 6. "Print after registering"
- **Checkbox.** The `/boxes/new` sheet gets a `print` checkbox, checked by default as in the mockup.
- **Redirect.** When `print` is set, the action redirects to `/boxes/print?box=…` with the new IDs instead of to `/boxes`. The flash message stays, so the confirmation is still shown.
- **URL length.** 24 IDs make a URL of about 200 characters, which is fine.

## Resolved During Implementation

- **Fixed QR mask.** Decision 2 assumed encoding takes well under a millisecond. It does not with `uqr`'s automatic mask selection, which scores all 8 masks: about 0.8 ms per code, so about 20 ms for a sheet of 24. That exceeds the Workers free-plan CPU budget. With a fixed mask (pattern 3, the one `uqr` picks most often for box URLs) a code takes about 0.07 ms, so a sheet takes about 2 ms. Every mask is valid per the QR standard, and automatic selection only slightly improves robustness. A unit test guards the cost, and scanning a real printed label (task 4.2) confirms readability.

## Risks / Trade-offs

- [The owner prints with "fit to page" and labels shrink] → A note on the page about 100% scale; the layout stays readable even at 95%.
- [Paper stickers in a freezer get damp] → Not something the software can solve. The README/summary suggests covering labels with clear tape. The QR keeps a quiet zone and level M error correction, which tolerates minor smudging.
- [Browser differences in print CSS] → The target is Chromium-based browsers on desktop, as used for the screenshots. Firefox and Safari get a manual check of one printed PDF.
- [`uqr` is a young package (0.1.x)] → Pinned exact version. A unit test decodes nothing, but it checks the matrix size and the deterministic SVG for a known input, so a behavior change on upgrade is noticed. The verification step scans a real printed label with a phone.

## Migration Plan

No database changes. Deploy adds the `PUBLIC_URL` var through `wrangler.jsonc`. Rollback is `wrangler rollback`.
