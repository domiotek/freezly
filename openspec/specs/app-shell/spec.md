# app-shell Specification

## Purpose

Defines the frame every authenticated Freezly screen lives in: the main sections, how the owner moves between them, and how that frame adapts between a phone and a desktop browser.

## Requirements

### Requirement: Main sections are always one step away
The authenticated app SHALL provide primary navigation to these sections from every main screen: Zamrażarka (home), Napełnij, Dania, Pudełka and Druk naklejek. The current section SHALL be visibly marked.

#### Scenario: Navigating between sections
- **WHEN** the owner is on any main section and selects another section in the navigation
- **THEN** that section opens and the navigation marks it as current

#### Scenario: Home
- **WHEN** the owner logs in without a return target, or opens the app root `/`
- **THEN** the Zamrażarka section opens

### Requirement: Phone layout uses a bottom tab bar
On narrow screens the navigation SHALL be a tab bar fixed to the bottom of the screen, reachable with the thumb, containing Zamrażarka, Napełnij, Dania and Pudełka, with Napełnij visually emphasized as the primary action. Druk naklejek SHALL be reachable from the Pudełka section.

#### Scenario: Phone width
- **WHEN** the app is displayed at a width of 760 px or less
- **THEN** the bottom tab bar is shown, stays visible while content scrolls, and no sidebar is shown

### Requirement: Desktop layout uses a sidebar
On wide screens the navigation SHALL be a sidebar listing all five sections, and content SHALL use the extra width (list and detail side by side where a section has both).

#### Scenario: Desktop width
- **WHEN** the app is displayed at a width above 760 px
- **THEN** a sidebar with all five sections is shown and the bottom tab bar is not

### Requirement: Logout is reachable from the shell
The shell SHALL offer a logout control on both layouts.

#### Scenario: Logging out from the shell
- **WHEN** the owner activates the logout control
- **THEN** the session ends as defined by access control and the login page is shown

### Requirement: Interface follows the device theme
The app SHALL render in a light or dark palette following the device's color-scheme preference, with readable contrast in both.

#### Scenario: Dark mode device
- **WHEN** the device prefers a dark color scheme
- **THEN** every screen of the shell renders with the dark palette

### Requirement: Interface language is Polish
All user-facing text SHALL be in Polish, and dates SHALL be formatted in the Polish locale.

#### Scenario: Viewing any screen
- **WHEN** the owner views any screen
- **THEN** labels, messages and dates are shown in Polish
