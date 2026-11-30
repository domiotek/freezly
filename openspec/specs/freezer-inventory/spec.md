# freezer-inventory Specification

## Purpose

Tracks what is in the freezer: meals frozen into boxes as batches, how long each batch stays good, the overview of everything still frozen, and taking boxes out.

## Requirements

### Requirement: Filling boxes creates one batch
The owner SHALL be able to fill one or more empty boxes in one step. The step takes a dish, a freeze date and the boxes. The dish is either an active one or a new one created in the same step with a name and a shelf life. This SHALL create one batch, which records the dish, the freeze date and optional notes. Each selected box SHALL then hold that batch. The freeze date SHALL default to today in the owner's time zone (Europe/Warsaw) and SHALL NOT be in the future.

#### Scenario: Filling three boxes
- **WHEN** the owner picks "Gulasz wołowy", keeps today's date, selects the empty boxes M2, M5 and L2 and confirms
- **THEN** one batch of "Gulasz wołowy" frozen today is created, the three boxes are full with it, and the owner sees a confirmation naming the dish and the number of boxes

#### Scenario: New dish while filling
- **WHEN** the owner enters the new dish "Kotlety z indyka" with a shelf life of 2 months, selects box S3 and confirms
- **THEN** the dish is created under the dish rules, a batch of it fills S3, and it is offered in later fills

#### Scenario: Invalid fill
- **WHEN** a fill is submitted with no box selected, with a box that is full, retired or unknown, with an archived or unknown dish, or with a date in the future or not a valid date
- **THEN** nothing is created or changed and the owner sees what to correct

#### Scenario: Filling from an empty box's page
- **WHEN** the owner opens the page of empty box M6 and chooses to fill it
- **THEN** Napełnij opens with M6 already selected

### Requirement: "Use by" date and status are computed from the dish
A batch's "use by" date SHALL be its freeze date plus its dish's current shelf life in days. A batch whose dish has no shelf life has no "use by" date. Each batch SHALL have a status computed against today in the owner's time zone:
- "expired" when the "use by" date has passed;
- "soon" when it is today or within the next 14 days;
- "ok" when it is later;
- "no date" when there is no "use by" date.

#### Scenario: Statuses
- **WHEN** today is 30 November and batches of a 90-day dish were frozen on 25 August, 10 September and 24 November
- **THEN** their "use by" dates are 23 November (expired), 9 December (soon) and 22 February (ok)

#### Scenario: Dish without a shelf life
- **WHEN** a batch's dish has no shelf life
- **THEN** the batch shows "bez terminu" and is never marked expired

### Requirement: Freezer overview lists what to eat first
The Zamrażarka section SHALL show:
- the number of full boxes;
- the number of empty boxes;
- the number of full boxes past their "use by" date;
- every batch that still has boxes in the freezer, ordered by "use by" date, earliest first, with batches without a date last.

Each batch SHALL show its dish, freeze date, age in days, status, a progress indication of its shelf life used, and the IDs of its boxes in the freezer. Each ID SHALL open that box. Expired batches SHALL be visibly marked.

#### Scenario: Order and counts
- **WHEN** the freezer holds an expired batch of "Bigos" in L1, a "soon" batch of "Leczo" in S1 and S2, and a batch of "Zupa pomidorowa" without a date in L3
- **THEN** the overview counts 4 full boxes and 1 past its date, and lists Bigos, then Leczo, then Zupa pomidorowa

#### Scenario: Empty freezer
- **WHEN** no box is full
- **THEN** the overview says the freezer is empty and offers to fill boxes

### Requirement: Taking a box out records history
The owner SHALL be able to take a full box out of the freezer after confirming. Taking out SHALL make the box empty and record a takeout with the box, its batch and today's date. A batch whose boxes are all taken out SHALL leave the freezer overview but remain in its dish's history.

#### Scenario: Taking out the last box of a batch
- **WHEN** box M3 holds the last remaining box of a batch of "Pierogi ruskie" and the owner takes it out and confirms
- **THEN** M3 is empty, a takeout of M3 dated today appears in the history of "Pierogi ruskie", and the batch is no longer listed in the freezer overview

#### Scenario: Cancelling
- **WHEN** the owner chooses to take a box out and then cancels
- **THEN** the box stays full and no takeout is recorded

#### Scenario: Taking out an empty box
- **WHEN** a take-out request names a box that is empty, retired or unknown
- **THEN** nothing changes and no takeout is recorded
