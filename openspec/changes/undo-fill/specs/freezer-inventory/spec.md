# Spec Delta

## ADDED Requirements

### Requirement: A mistaken fill can be undone
The owner SHALL be able to undo the fill of a full box after confirming. The box becomes empty and no takeout is recorded. When the box's batch is also in other boxes, the owner SHALL be able to undo either only that box or all of the batch's boxes still in the freezer. A batch left with no boxes and no takeouts SHALL be removed, so it no longer appears in its dish's history. A batch that has takeouts SHALL stay in the history with them.

#### Scenario: Undoing one box of a batch
- **WHEN** a batch of "Gulasz wołowy" fills M2, M5 and L2 and the owner undoes the fill of M5 only
- **THEN** M5 is empty, M2 and L2 still hold the batch, no takeout is recorded, and the dish's history shows the batch in 2 boxes

#### Scenario: Undoing a whole mistaken batch
- **WHEN** a batch fills M2, M5 and L2, has no takeouts, and the owner undoes the whole batch from M5's page
- **THEN** M2, M5 and L2 are empty, no takeout is recorded, and the batch no longer appears in the dish's history or the freezer overview

#### Scenario: Batch with history keeps it
- **WHEN** M7 was taken out of a batch earlier and the owner undoes the fill of the batch's last remaining box
- **THEN** that box is empty, and the batch stays in the dish's history with its takeout of M7

#### Scenario: Cancelling
- **WHEN** the owner opens the undo confirmation and cancels
- **THEN** the box stays full and nothing changes

#### Scenario: Undoing an empty box
- **WHEN** an undo request names a box that is empty, retired or unknown
- **THEN** nothing changes
