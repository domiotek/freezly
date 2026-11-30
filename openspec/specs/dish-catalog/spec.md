# dish-catalog Specification

## Purpose

Keeps the owner's dishes: each dish is defined once, with an optional shelf life that decides how long its frozen batches stay good, and collects its history of batches and takeouts.

## Requirements

### Requirement: Owner defines dishes once
The owner SHALL be able to create a dish with a name, a shelf life chosen from 1, 2, 3, 4, 6 or 12 months or "no date", and optional notes. A name SHALL be required, and no two active dishes SHALL share a name, ignoring case and surrounding spaces. One month SHALL count as 30 days, and 12 months as 365 days.

#### Scenario: Creating a dish
- **WHEN** the owner creates the dish "Gulasz wołowy" with a shelf life of 3 months and the note "Z papryką"
- **THEN** the dish appears in the Dania list with its shelf life, and it can be chosen when filling boxes

#### Scenario: Duplicate or empty name
- **WHEN** the owner creates a dish with an empty name, or with the name " gulasz wołowy " while "Gulasz wołowy" exists and is not archived
- **THEN** no dish is created and the owner is told what to correct

### Requirement: Owner can edit a dish
The owner SHALL be able to change a dish's name, shelf life and notes, under the same rules as when creating it. A changed shelf life SHALL apply to every batch of the dish, including batches already in the freezer.

#### Scenario: Changing the shelf life
- **WHEN** a batch of "Leczo" was frozen on 1 September with a shelf life of 4 months and the owner changes the shelf life to 2 months
- **THEN** that batch's "use by" date becomes 31 October

### Requirement: Dish list is searchable and hides archived dishes
The Dania section SHALL list active dishes alphabetically in Polish collation. Each row SHALL show the dish's shelf life, the date it was last frozen if any, and how many of its boxes are in the freezer. The owner SHALL be able to narrow the list by a text search on the name, ignoring case. Archived dishes SHALL be listed separately on request.

#### Scenario: Searching
- **WHEN** the owner searches for "gul" while "Gulasz wołowy" and "Leczo" exist
- **THEN** only "Gulasz wołowy" is listed

#### Scenario: No dishes yet
- **WHEN** the owner opens Dania before creating any dish
- **THEN** the page explains that there are no dishes yet and offers to add one

### Requirement: Dishes are archived, never deleted
The owner SHALL be able to archive a dish and restore it later. An archived dish SHALL NOT be offered when filling boxes. Its batches, boxes in the freezer and history SHALL stay unchanged and visible.

#### Scenario: Archiving a dish with boxes in the freezer
- **WHEN** the owner archives "Bigos" while box L1 holds a batch of it
- **THEN** "Bigos" disappears from the active list and from the dish choice when filling, while L1 still shows Bigos and its "use by" date

#### Scenario: Restoring
- **WHEN** the owner restores an archived dish
- **THEN** it is listed among active dishes again and can be chosen when filling

#### Scenario: Restoring onto a taken name
- **WHEN** the owner restores an archived dish whose name is now used by another active dish
- **THEN** the dish stays archived and the owner is told to rename one of them first

### Requirement: Dish page shows its history
Each dish SHALL have a page showing:
- its name, shelf life, notes and whether it is archived;
- the number of its boxes in the freezer, the number taken out, and the average number of days taken-out boxes spent frozen;
- its batches, newest first, each with its freeze date, the number of boxes it was frozen in, how many were taken out, its notes, its status, and the IDs of its boxes still in the freezer;
- its takeouts, newest first, each with its date, box ID and days spent frozen.

#### Scenario: Dish with history
- **WHEN** "Gulasz wołowy" has a batch frozen on 2 September in 4 boxes, all taken out, and a batch frozen on 12 November in 3 boxes, 1 taken out
- **THEN** its page shows 2 boxes in the freezer and 5 taken out, lists the November batch first with its 2 remaining box IDs, marks the September batch as eaten, and lists the 5 takeouts newest first

#### Scenario: Dish never frozen
- **WHEN** the owner opens a dish that has no batches
- **THEN** the page says the dish has not been frozen yet

#### Scenario: Unknown dish
- **WHEN** the owner opens the page of a dish that does not exist
- **THEN** the page says so and the response status is 404
