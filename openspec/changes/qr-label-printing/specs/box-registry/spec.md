# Spec Delta

## MODIFIED Requirements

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
