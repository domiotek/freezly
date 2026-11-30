# Proposal

## Why

A fill can go wrong: the wrong box ticked, the wrong dish or date, or boxes marked that never went into the freezer. Today the only way to empty such a box is "Wyjmij z zamrażarki". That records a takeout, so a meal that was never eaten appears in the dish's history and skews its stats (eaten count, average days frozen). The owner needs a way to say "this fill did not happen".

## What Changes

- On a full box's page, a quiet "Cofnij napełnienie" link opens a confirmation. It explains the difference from taking out: the box becomes empty and nothing is added to the history.
- When the batch is in several boxes, the confirmation offers both choices: undo only this box, or undo the whole batch (all its boxes still in the freezer).
- A batch left with no boxes and no takeouts is removed, so a mistaken fill leaves no trace in the dish's history. A batch that already has takeouts stays, with its remaining history.
- Fixing a mistake is then: undo, and fill again correctly.

Out of scope:
- Editing a batch's dish, date or notes in place.
- Moving a meal between boxes.
- Undoing a takeout.
- A time limit on undo.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `freezer-inventory`: a new requirement that a mistaken fill can be undone, for one box or the whole batch, without recording history.
- `box-registry`: the full box page also offers undoing the fill.

## Impact

- `app/lib/freezer.server.ts` gets an undo query: one guarded `db.batch` that empties the boxes and deletes the batch only when nothing references it.
- `app/lib/box-actions.server.ts` gets `intent=undo` (one box) and `intent=undo-batch`. `BoxDetail` gets the link and the `?confirm=undo` sheet.
- `CLAUDE.md`: the "nothing with history is hard-deleted" rule gains its one exception. A batch with no boxes and no takeouts has no history and may be deleted.
- No migration, no new dependencies.
