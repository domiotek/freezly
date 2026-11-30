# Proposal

## Why

Every other Freezly feature points at a box: filling puts a batch into boxes, taking out frees one, and each printed QR sticker opens one box's page. Boxes have to exist in the app, with stable IDs, before dishes, batches or labels can be built. The Pudełka section and the `/b/<id>` URL are still placeholders.

## What Changes

- New `boxes` table in D1, the first domain table, with its migration.
- Bulk registration: the owner picks a size (S, M or L) and a count, and the app creates that many boxes with the next free IDs for that size (for example M9–M14). IDs are never reused, not even after a box is retired.
- Pudełka section (`/boxes`): per-size counts, box tiles grouped by size with their state, a state filter, the list of retired boxes and an "add boxes" sheet. On desktop, selecting a box opens its details beside the list, as in the mockups.
- Box page at `/b/<id>`, the address encoded in QR stickers. It shows one of: the box does not exist, the box is empty, the box is retired. The "filled" state is added by `dishes-and-batches`.
- Retiring a box, with a confirmation step; the box stays in the database and its sticker URL keeps working. A retired box can be restored.

Out of scope: dishes, batches, filling and taking out (`dishes-and-batches`); printing QR labels, including "print stickers after registering" (`qr-label-printing`); the freezer overview.

## Capabilities

### New Capabilities
- `box-registry`: the inventory of physical boxes. Covers registering boxes in bulk with size-based IDs, listing and filtering them, the per-box page reached from a QR sticker, and retiring and restoring boxes.

### Modified Capabilities
None. `app-shell` already defines the Pudełka section and its navigation; this change fills that section with content, without changing navigation requirements.

## Impact

- `app/db/schema.ts` gets the `boxes` table, plus the first generated migration in `migrations/`. It must be applied locally and to production D1 before deploy.
- New and changed routes: `/boxes` (replaces the placeholder), `/boxes/new`, `/boxes/:id`, `/b/:id`.
- New shared UI pieces ported from the mockups (box tag, tiles, segmented filter, stepper, bottom sheet / modal) in `app/components/` and `app/app.css`.
- No new dependencies.
