# Design

## Context

See proposal.md for motivation and the specs for behavior. Relevant code:
- **`takeOut` in `app/lib/freezer.server.ts`:** one `db.batch` of guarded statements (`INSERT … SELECT` plus `UPDATE … WHERE batch_id IS NOT NULL`).
- **`boxAction` in `app/lib/box-actions.server.ts`:** dispatches on `intent` and redirects with a flash message.
- **`BoxDetail`:** confirmation steps are URL parameters (`?confirm=take`, `?confirm=retire`) rendered in `Sheet`, and `Anuluj` is a link.
- **Schema:** there is no `ON DELETE` cascade. `takeouts.batch_id` and `boxes.batch_id` reference `batches.id`, and D1 enforces foreign keys.

## Decisions

### 1. Undo is one guarded batch; the batch row is deleted only when unreferenced
For `undo` (one box) or `undo-batch` (all boxes of the box's batch):
```
-- batchId read from the box first; every statement re-checks it
UPDATE boxes SET batch_id = NULL
  WHERE batch_id = :batchId AND (:wholeBatch OR id = :boxId);
DELETE FROM batches
  WHERE id = :batchId
    AND NOT EXISTS (SELECT 1 FROM boxes    WHERE batch_id = :batchId)
    AND NOT EXISTS (SELECT 1 FROM takeouts WHERE batch_id = :batchId);
```
- **Why one transaction.** Both statements run in one `db.batch`, so a failure leaves nothing half-done.
- **Why the guards.** The `UPDATE` matches on the batch read just before. If the box was emptied or refilled in the meantime, it matches nothing. The `DELETE` only removes a batch nothing points to, so no foreign key can fail and no history is lost.
- **Stale requests.** The action reports "Pudełko M5 jest już puste." when the update changed nothing, the same way take-out does.

Alternatives:
- Soft-deleting the batch with a flag, as is done for dishes and boxes. Rejected because a batch with no boxes and no takeouts never existed for the owner, so a flag would only add filtering everywhere.
- Undoing only through deleting the batch. Rejected because it would not cover "wrong box ticked in an otherwise correct fill".

### 2. UI: a quiet link and a separate confirmation step
- **Link.** Below "Wyjmij z zamrażarki" there is a `link quiet` "Cofnij napełnienie", leading to `?confirm=undo`.
- **Sheet.** It is titled "Cofnąć napełnienie M5?" and says the box becomes empty without an entry in history. It also says that a meal that was eaten should be taken out with "Wyjmij" instead.
- **Buttons with siblings.** "Cofnij tylko M5" (`intent=undo`) and "Cofnij całą partię (M2, M5, L2)" (`intent=undo-batch`), then "Anuluj".
- **Buttons without siblings.** "Cofnij napełnienie" and "Anuluj".
- **Styling.** The undo buttons use the neutral style rather than the danger style: undoing is reversible by filling again.

This follows the existing confirm-in-URL pattern, so it works without JavaScript.

### 3. Messages
- **One box:** "Cofnięto napełnienie M5."
- **Whole batch:** "Cofnięto napełnienie: M2, M5, L2."

Both redirect back to the same box page, which now shows the empty state with its "Napełnij" button, ready to fill again correctly.

## Risks / Trade-offs

- [Undo used instead of "Wyjmij" for a meal actually eaten, losing history] → The sheet text spells out the difference, and the link is visually secondary to the main action.
- [Hard delete breaks the "nothing with history is deleted" rule] → Only rows with no references are deleted, which by definition carry no history. CLAUDE.md records this exception.

## Migration Plan

Code only; deploy with `npm run deploy`, rollback with `wrangler rollback`.
