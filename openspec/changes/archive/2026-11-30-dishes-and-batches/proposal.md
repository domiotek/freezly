# Proposal

## Why

Boxes exist now, but nothing can go into them. The point of Freezly is to know what is in the freezer and what to eat first. That needs three things: dishes defined once, each cooking session frozen into boxes as a batch, and each box taken out again with a trace in its dish's history. The Zamrażarka, Napełnij and Dania sections are still placeholders, and the "Pełne" filter in Pudełka is always empty.

## What Changes

- **Dishes** (Dania, `/dishes`): the owner defines a dish once, with a name, an optional shelf life (1–12 months or none) and notes. Dishes can be edited, searched, and archived or restored, never deleted. Each dish has a page (`/dishes/<id>`) with its batches, boxes still in the freezer, takeout history and simple stats.
- **Filling** (Napełnij, `/fill`): the owner picks an existing dish or creates one inline, sets the freeze date (default today), selects one or more empty boxes and confirms. This creates one batch and fills those boxes. Opening Napełnij from an empty box's page preselects that box.
- **"Use by" date**: the freeze date plus the dish's shelf life, computed on read. Status is "ok", "soon" (14 days or less left), "expired" or "no date". Changing a dish's shelf life updates every batch of that dish.
- **Taking out**: from a full box's page, "Wyjmij z zamrażarki" with confirmation empties the box and records a takeout (box, batch, date) in the dish's history.
- **Freezer overview** (Zamrażarka, `/`): counts of full boxes, empty boxes and boxes past their date, then the batches still in the freezer, shortest "use by" first, each with its dish, freeze date, status and box IDs. On desktop, a box opens beside the overview. Scanning a sticker (`/b/<id>`) lands in the same layout.
- **Boxes, extended**:
  - `/b/<id>` and the Pudełka panel show the filled state: dish, status, freeze and "use by" dates, batch notes, other boxes of the batch, and take-out.
  - Pudełka tiles show the dish and its status.
  - The "Pełne" filter works.
  - A full box cannot be retired.

Out of scope:
- QR label printing (`qr-label-printing`).
- Undoing a mistaken fill or editing a batch after it is created. To fix one, take the box out.
- Moving a meal between boxes.
- Dates other than today for takeouts.

## Capabilities

### New Capabilities
- `dish-catalog`: the owner's list of dishes. Covers defining, editing, searching, and archiving or restoring dishes, and the dish page with its batches, takeout history and stats.
- `freezer-inventory`: what is in the freezer. Covers filling empty boxes as one batch, computing "use by" and its status, the freezer overview, and taking a box out with its takeout record.

### Modified Capabilities
- `box-registry`:
  - The box list shows full boxes with their dish and status, and the "Pełne" filter returns them.
  - The box page gains the filled state.
  - Retiring is limited to empty boxes.

## Impact

- **Database:** new tables `dishes`, `batches` and `takeouts`, plus a nullable `batch_id` on `boxes`. One migration, applied locally and to production D1 before deploy.
- **Routes:**
  - New: `/dishes/new`, `/dishes/:id` and dish editing.
  - Replaced placeholders: `/`, `/fill`, `/dishes`.
  - `/b/:id` moves under the freezer overview so desktop shows the box beside it, with the same URL.
  - `/boxes` and `/boxes/:id` gain full-box content.
- **Shared code:** box detail, box queries and the retire action change. New date helpers compute today's date in the owner's time zone (Europe/Warsaw).
- **Dependencies:** none new.
