# box-registry Specification

## Purpose

Keeps the inventory of the owner's physical freezer boxes: each box has a permanent, human-readable ID printed on its sticker, and the app knows whether the box is empty or retired.

## Requirements

### Requirement: Boxes are registered in bulk by size
The owner SHALL be able to register between 1 and 24 boxes in one step by choosing a size (S, M or L) and a count. Before confirming, the app SHALL show the IDs that will be created. New boxes start empty. The owner SHALL be able to choose, in the same step, to continue straight to printing the new boxes' labels.

#### Scenario: Registering six medium boxes
- **WHEN** boxes M1 to M8 exist and the owner registers 6 boxes of size M
- **THEN** boxes M9, M10, M11, M12, M13 and M14 are created, all empty, and the owner sees a confirmation naming the range M9–M14

#### Scenario: Preview before confirming
- **WHEN** the owner chooses size L and count 3 while boxes L1 to L5 exist
- **THEN** the form shows that L6, L7 and L8 will be created, before anything is saved

#### Scenario: Count out of range
- **WHEN** a registration request asks for 0 boxes, more than 24 boxes, or a size other than S, M or L
- **THEN** no box is created and the owner sees what to correct

#### Scenario: Printing right after registering
- **WHEN** the owner registers 6 boxes of size M with "Potem przejdź do druku naklejek" checked
- **THEN** the boxes are created and Druk naklejek opens with exactly the new boxes selected

### Requirement: Box IDs are permanent and never reused
A box ID SHALL consist of the size letter followed by a number, numbered separately for each size starting at 1. A new box SHALL get the number following the highest number ever used for its size, including retired boxes, so an ID is never assigned twice.

#### Scenario: Numbering continues after a retired box
- **WHEN** S1 to S6 exist, S6 is retired, and the owner registers 1 box of size S
- **THEN** the new box is S7, and S6 stays retired

#### Scenario: First box of a size
- **WHEN** no box of size L exists and the owner registers 2 boxes of size L
- **THEN** boxes L1 and L2 are created

### Requirement: Box list shows every box and its state
The Pudełka section SHALL show, for each size, the number of boxes in use and how many of them are empty. It SHALL list all non-retired boxes grouped by size in numeric order. Each box SHALL show its state: "empty", or for a full box its dish and that batch's status. The IDs of retired boxes SHALL be listed separately. Selecting a box SHALL open its details.

#### Scenario: Viewing the list
- **WHEN** the owner opens Pudełka with boxes S1, S2, M1 and a retired M2
- **THEN** S1 and S2 appear under S and M1 under M, each marked empty, M2 is listed among retired boxes, and the S count shows 2

#### Scenario: Full box in the list
- **WHEN** box M5 holds a batch of "Gulasz wołowy" whose status is "soon"
- **THEN** M5's tile shows "Gulasz wołowy" with the "soon" marking, and the M count of empty boxes does not include it

#### Scenario: Numeric order
- **WHEN** boxes M2, M10 and M9 exist
- **THEN** they are listed as M2, M9, M10

#### Scenario: No boxes yet
- **WHEN** the owner opens Pudełka before registering any box
- **THEN** the page explains that there are no boxes yet and offers to add the first ones

### Requirement: Box list can be filtered by state
The owner SHALL be able to narrow the list to boxes in one state (all, empty, full). The chosen filter SHALL be reflected in the page address so it survives a reload.

#### Scenario: Showing only empty boxes
- **WHEN** the owner selects the "Puste" filter
- **THEN** only empty boxes are listed and reloading the page keeps the filter

#### Scenario: Showing only full boxes
- **WHEN** the owner selects the "Pełne" filter while M5 and L1 are full and the rest are empty
- **THEN** only M5 and L1 are listed

### Requirement: Box page answers for any scanned ID
The page `/b/<id>` SHALL show the box with that ID, its size and its state: empty (with a way to fill it), full (see "Full box page shows its meal") or retired. For an ID that does not belong to any box, including malformed IDs, the page SHALL say that such a box does not exist and respond with status 404. IDs SHALL be matched case-insensitively and shown in upper case.

#### Scenario: Empty box
- **WHEN** the owner opens `/b/M6` and M6 is empty
- **THEN** the page shows M6, its size (średnie), that the box is empty, and a way to fill it

#### Scenario: Unknown box
- **WHEN** the owner opens `/b/X9` or `/b/M99` and no such box exists
- **THEN** the page says that box X9 (or M99) does not exist, points to the Pudełka section, and the response status is 404

#### Scenario: Lower-case ID
- **WHEN** the owner opens `/b/m6`
- **THEN** the app shows box M6 at the address `/b/M6`

#### Scenario: Retired box
- **WHEN** the owner opens the page of a retired box
- **THEN** the page says the box is retired and offers to restore it

### Requirement: Owner can retire and restore a box
The owner SHALL be able to retire an empty box after confirming. A full box SHALL NOT be retirable until it is taken out. A retired box SHALL disappear from the main list, cannot be used for new meals, and keeps its ID and page. The owner SHALL be able to restore a retired box, making it empty and usable again.

#### Scenario: Retiring with confirmation
- **WHEN** the owner chooses to retire box M6 and confirms
- **THEN** M6 is marked retired, appears among retired boxes, and its page reports it as retired

#### Scenario: Cancelling retirement
- **WHEN** the owner chooses to retire box M6 and then cancels
- **THEN** M6 stays empty and unchanged

#### Scenario: Full box cannot be retired
- **WHEN** box M2 is full and a request to retire it is made
- **THEN** M2 stays full and not retired, and its page offers no retire option

#### Scenario: Restoring
- **WHEN** the owner restores retired box M6
- **THEN** M6 is empty again and listed under M

### Requirement: Full box page shows its meal
For a full box, the box page SHALL show:
- the dish;
- the batch's status, freeze date with age in days, and "use by" date;
- the batch notes;
- the IDs of the batch's other boxes still in the freezer;
- a link to the dish's page;
- a way to take the box out.

#### Scenario: Full box
- **WHEN** the owner opens `/b/M2` and M2 holds a batch of "Gulasz wołowy" frozen on 12 November, which is also in M5 and L2
- **THEN** the page shows "Gulasz wołowy", its status, the freeze date with its age, the "use by" date, M5 and L2 as the other boxes of the batch, and a way to take M2 out

#### Scenario: Last box of a batch
- **WHEN** the owner opens the page of a full box whose batch has no other boxes in the freezer
- **THEN** the page says it is the last box of that batch
