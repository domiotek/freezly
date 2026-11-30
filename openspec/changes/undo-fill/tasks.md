# Tasks

## 1. Undo

- [ ] 1.1 Implement `undoFill(boxId, wholeBatch)` in `app/lib/freezer.server.ts`: read the box's batch, then one `db.batch` with the guarded `UPDATE` and the conditional `DELETE` from design decision 1. Return the emptied box IDs. Add `intent=undo` and `intent=undo-batch` to `boxAction` with the flash messages. Verify with curl on the dev server:
  - "Undoing one box of a batch";
  - "Undoing a whole mistaken batch" (the batch row is gone);
  - "Batch with history keeps it" (the batch row and its takeout remain);
  - "Undoing an empty box" (empty, retired and unknown boxes give no change);
  - no `takeouts` row is ever added.
- [ ] 1.2 In `BoxDetail`, add the "Cofnij napełnienie" link and the `?confirm=undo` sheet, with one-box and whole-batch buttons when siblings exist and a single button otherwise. Verify "Full box" (the link is shown) and "Cancelling", with and without JavaScript, plus screenshots of the sheet at 390 px and 1280 px in both themes with no console errors.

## 2. Release

- [ ] 2.1 Note in `CLAUDE.md` the single exception to "nothing with history is hard-deleted": a batch with no boxes and no takeouts. Run `npm test`, `npm run typecheck` and `npm run build`, then `npm run deploy`. Verify that the owner undoes a test fill on the phone and that the dish's history shows no trace of it.

## Workflow follow-up

- Archive the change with `/openspec-archive-change` after the owner has tried it.
