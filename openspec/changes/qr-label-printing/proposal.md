# Proposal

## Why

Each box already has a permanent page at `/b/<id>`, but nothing physical points to it yet. The owner needs stickers to scan a box at the freezer. Each sticker carries a QR code with the box's URL and its ID in large letters. Printing many at once matters because boxes are registered in bulk. Druk naklejek (`/boxes/print`) is still a placeholder.

## What Changes

- **Druk naklejek (`/boxes/print`):**
  - The owner selects boxes (any boxes in use, empty or full) individually, or with "all", "only S/M/L" and "clear".
  - A preview shows the A4 sheets that will print, with the label and sheet counts.
  - "Drukuj" opens the browser's print dialog, which can also save a PDF.
  - The selection lives in the URL, so the page can be reloaded or bookmarked.
- **Label sheet for a home printer on plain A4 paper:**
  - 24 labels per page in a 3 × 8 grid, inside a 10 mm margin that home printers can reach.
  - Labels are about 63 × 35 mm, with light cut lines.
  - Each label has a QR code of `https://freezly.omiotech.pl/b/<id>`, the box ID in large monospace type, the size name and "freezly".
  - Printing always starts with the first label of a sheet; more than 24 boxes continue on further pages.
  - Only the sheets print, not the app's navigation.
- **Printing right after registering:** the "add boxes" sheet gets the mockup's "Potem przejdź do druku naklejek" option. When checked, registering opens Druk naklejek with the new boxes selected. This step was deferred here by `box-registry`.

Out of scope:
- Dedicated label stock with other dimensions.
- Choosing a start position on a partially used sheet (the owner chose to always start at the first label).
- Server-side PDF generation.
- Reprint history.

## Capabilities

### New Capabilities
- `label-printing`: printable QR stickers for boxes. Covers selecting boxes, the label content and the URL it encodes, the A4 sheet layout for a home printer, the on-screen preview, and printing.

### Modified Capabilities
- `box-registry`: bulk registration gains the option to continue straight to printing the new boxes' labels.

## Impact

- **Routes:** `/boxes/print` replaces its placeholder. The `/boxes/new` action can redirect to it.
- **New dependency:** a small, dependency-free QR encoder. It is used only on the server, so the browser bundle does not grow.
- **Config:** a `PUBLIC_URL` variable in `wrangler.jsonc` fixes the origin encoded in QR codes. Stickers printed from a dev server therefore still point at production.
- **Styles:** print CSS (`@page`, `@media print`) in `app.css`.
