# access-control Specification

## Purpose

Restricts Freezly to its single owner: the owner proves knowledge of one shared secret once per device and then uses the app without logging in again for a long time.

## Requirements

### Requirement: All routes require a session except login
The system SHALL serve every page and every data-changing action only to requests carrying a valid session. The login page and static assets SHALL be reachable without a session.

#### Scenario: Protected page without session
- **WHEN** a request without a session cookie asks for any page other than the login page
- **THEN** the system responds with a redirect to the login page and returns no app data

#### Scenario: Protected action without session
- **WHEN** a data-changing request (form submission) arrives without a valid session
- **THEN** the system rejects it without changing any data and redirects to the login page

#### Scenario: Static assets without session
- **WHEN** a request without a session asks for a static asset (script, stylesheet, icon)
- **THEN** the system serves the asset

### Requirement: Owner logs in with the shared secret
The system SHALL accept a login when the submitted secret equals the configured owner secret, and reject it otherwise. Comparison SHALL take the same time regardless of how much of the secret matches.

#### Scenario: Correct secret
- **WHEN** the owner submits the correct secret on the login page
- **THEN** the system starts a session on that device and redirects into the app

#### Scenario: Wrong secret
- **WHEN** someone submits an incorrect or empty secret
- **THEN** the system shows the login page again with an error message, starts no session, and does not reveal anything about the correct secret

### Requirement: Login returns to the requested page
When an unauthenticated request for a page is redirected to login, the system SHALL return the owner to that page after a successful login. Only paths within the app SHALL be accepted as return targets.

#### Scenario: Scanned QR link on a new device
- **WHEN** the owner opens `/b/M2` on a device without a session, then logs in correctly
- **THEN** the system redirects to `/b/M2`

#### Scenario: Foreign return target
- **WHEN** the login page receives a return target pointing outside the app (another host, or a protocol-relative URL such as `//evil.example`)
- **THEN** the system ignores it and redirects to the app's home page after login

### Requirement: Session lasts one year
A session SHALL remain valid for 365 days from login. The session cookie SHALL be inaccessible to page scripts, sent only over HTTPS in production, and not sent with cross-site form submissions.

#### Scenario: Returning within a year
- **WHEN** the owner opens the app 200 days after logging in on that device
- **THEN** the app opens without asking for the secret

#### Scenario: Expired session
- **WHEN** the owner opens the app more than 365 days after logging in on that device
- **THEN** the system redirects to the login page

#### Scenario: Tampered cookie
- **WHEN** a request carries a session cookie whose contents were altered or forged
- **THEN** the system treats the request as having no session

### Requirement: Owner can log out
The system SHALL let the owner end the session on the current device.

#### Scenario: Logout
- **WHEN** the owner chooses to log out
- **THEN** the session cookie is removed and the next page request redirects to the login page

### Requirement: Rotating the secret ends all sessions
Changing the configured owner secret SHALL invalidate every session issued under the previous secret.

#### Scenario: Secret rotated
- **WHEN** the owner secret is replaced and a device presents a session issued before the change
- **THEN** the system treats the request as having no session and redirects to the login page

### Requirement: App is hidden from search engines
The system SHALL instruct crawlers not to index any page.

#### Scenario: Crawler visits the login page
- **WHEN** any page, including the login page, is served
- **THEN** the response tells crawlers not to index or follow it
