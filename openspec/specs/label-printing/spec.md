# label-printing Specification

## Purpose

Prints the QR stickers that link each physical box to its page: the owner picks boxes, previews the A4 sheets and prints them on a home printer.

## Requirements

### Requirement: Owner selects boxes to print
Druk naklejek SHALL list every box in use (empty or full, not retired) grouped by size in numeric order. The owner SHALL be able to select boxes one by one, select all, select only one size, or clear the selection. The selection SHALL be reflected in the page address, so reloading keeps it.

#### Scenario: Selecting one size
- **WHEN** boxes S1–S6, M1–M8 and L1–L5 exist and the owner chooses "Tylko M"
- **THEN** M1 to M8 are selected and nothing else

#### Scenario: Reloading keeps the selection
- **WHEN** the owner has selected S2, M5 and L1 and reloads the page
- **THEN** S2, M5 and L1 are still selected

#### Scenario: Retired or unknown boxes in the address
- **WHEN** the address asks for a retired box, an unknown box or a malformed ID
- **THEN** that entry is ignored and only boxes in use are selected

### Requirement: Each label links to its box page
Each label SHALL carry:
- a QR code encoding the box page URL on the production domain, for example `https://freezly.omiotech.pl/b/M6`, whichever server rendered the page;
- the box ID in large type;
- the size name;
- the word "freezly".

The QR code SHALL be scannable by a phone camera from about 20 cm when printed at 100% scale.

#### Scenario: Scanning a printed label
- **WHEN** the owner scans the label of box M6 with a phone camera
- **THEN** the phone opens `https://freezly.omiotech.pl/b/M6`

#### Scenario: Printing from a development server
- **WHEN** labels are printed from a local or preview deployment
- **THEN** their QR codes still encode the production URL

### Requirement: Labels print on plain A4 paper from a home printer
Printing SHALL produce A4 portrait pages, each holding up to 24 labels in 3 columns and 8 rows, in the selection's order:
- size S, M, L, then numeric;
- starting at the first position of the first page;
- continuing onto as many pages as needed.

Nothing SHALL print within 10 mm of the paper edge. Labels SHALL be separated by light cut lines. Only the label sheets SHALL print, not the app's navigation or controls.

#### Scenario: Thirty labels
- **WHEN** the owner prints 30 selected boxes
- **THEN** two pages print: the first with 24 labels, the second with 6 labels in its first positions

#### Scenario: Print output
- **WHEN** the owner prints from Druk naklejek
- **THEN** the printed pages contain only label sheets, with no app header, navigation or buttons

### Requirement: Preview before printing
The page SHALL show a scaled preview of the sheets with the selected labels, plus the number of labels and sheets. Printing SHALL be offered only when at least one box is selected. Without a selection, the page SHALL say that nothing is selected.

#### Scenario: Counts
- **WHEN** 30 boxes are selected
- **THEN** the page says 30 labels on 2 sheets and the preview shows both sheets

#### Scenario: Nothing selected
- **WHEN** no box is selected
- **THEN** the page says that nothing is selected and printing is not offered

#### Scenario: No boxes yet
- **WHEN** no box is in use
- **THEN** the page says there are no boxes to print and offers to add boxes
