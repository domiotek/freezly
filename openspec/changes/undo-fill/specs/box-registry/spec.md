# Spec Delta

## MODIFIED Requirements

### Requirement: Full box page shows its meal
For a full box, the box page SHALL show:
- the dish;
- the batch's status, freeze date with age in days, and "use by" date;
- the batch notes;
- the IDs of the batch's other boxes still in the freezer;
- a link to the dish's page;
- a way to take the box out;
- a less prominent way to undo the fill as a mistake, kept visually separate from taking out.

#### Scenario: Full box
- **WHEN** the owner opens `/b/M2` and M2 holds a batch of "Gulasz wołowy" frozen on 12 November, which is also in M5 and L2
- **THEN** the page shows "Gulasz wołowy", its status, the freeze date with its age, the "use by" date, M5 and L2 as the other boxes of the batch, a way to take M2 out, and a way to undo the fill

#### Scenario: Last box of a batch
- **WHEN** the owner opens the page of a full box whose batch has no other boxes in the freezer
- **THEN** the page says it is the last box of that batch
