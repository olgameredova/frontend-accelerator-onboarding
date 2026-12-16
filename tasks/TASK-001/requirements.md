# TASK-001 Requirements: Training Sessions Workspace

Source: `tasks/TASK-001/TASK.md` (onboarding brief). Application Root: repository root (only frontend candidate).

## Goal

A trainer can open a workspace, see training sessions loaded through a replaceable mock request boundary, filter them by one status, and create a new session (title + future date/time) that then appears in the list.

## Repository Facts (observed)

- Vite 8 + React 19 + TypeScript 7; npm (`package-lock.json`); scripts: `dev`, `build`, `lint` (oxlint), `preview`.
- `src/App.tsx` is still the Vite starter page.
- **No test runner** is installed and there is no `test` script.
- **No HTTP client and no mock mechanism** exist (no MSW, no fetch wrapper).
- No `specs/` or `docs/` living specifications exist.

## Functional Requirements

| ID | Requirement |
| --- | --- |
| FR-1 | The workspace loads the list of training sessions from a mock API when opened. |
| FR-2 | Each session shows its title, status, and start date/time. |
| FR-3 | The user can filter the list with `All` and exactly one status option. |
| FR-4 | The user can open a create-session form from the workspace. |
| FR-5 | The user can create a session by entering a title and a start date/time. |
| FR-6 | Input is validated on the client before a create request is sent (see Validation Rules). |
| FR-7 | Only one create request can be in flight per submission. |
| FR-8 | A successfully created session appears in the visible list without a page reload. |
| FR-9 | All session data goes through a replaceable HTTP-style request boundary; UI components do not import mock data directly. |
| FR-10 | Loading and request-error states are shown and recoverable (see Loading and Error States). |
| FR-11 | At least one behavior-level automated test covers filtering or successful creation. |

## User Flows

### UF-1 View sessions
1. Trainer opens the app.
2. Loading indicator appears while the list request is pending.
3. List renders sessions (title, status, start date/time); `All` filter is selected.
   - Alt: request fails → error message + `Retry`; retry returns to step 2.
   - Alt: zero sessions → empty message.

### UF-2 Filter by status
1. From a loaded list, trainer selects the status option.
2. Only sessions with that status are shown (or an empty-result message).
3. Trainer selects `All` → full list is shown again.

### UF-3 Create session
1. Trainer activates the create control; the form opens.
2. Trainer enters title and date/time and submits.
   - Alt: invalid input → field-level validation message(s); no request sent; values kept.
3. Submit control is disabled while the request is pending.
4. On success → form closes or resets; the new session is visible in the list.
   - Alt: request fails → error message shown, values kept, trainer can resubmit.

## Validation Rules

| Field | Rule | Message (suggested) |
| --- | --- | --- |
| Title | Required after trimming whitespace | "Title is required." |
| Title | Trimmed length ≥ 3 | "Title must be at least 3 characters." |
| Title | Trimmed length ≤ 80 | "Title must be at most 80 characters." |
| Date/time | Required (both date and time) | "Start date and time are required." |
| Date/time | Must be strictly later than the current moment, evaluated at submit time | "Start date and time must be in the future." |

- Validation runs on submit at minimum; when invalid, no request is sent.
- The trimmed title is the value sent and displayed.
- Messages are associated with their fields (visible next to the field, programmatically linked).

## Loading and Error States

| Context | State | Required behavior |
| --- | --- | --- |
| List | Loading | Visible loading indicator; no list or empty message shown as final. |
| List | Error | Understandable message (not a raw error) + `Retry` that re-issues the request. |
| List | Empty (no sessions) | Short empty message. |
| List | Empty (filter no match) | Short "no sessions match this filter" message. |
| Create | Pending | Submit disabled / repeat submits ignored; pending feedback (e.g. "Creating…"). |
| Create | Error | Message shown, form values kept, user can resubmit. |
| Create | Success | New session in list; form closed or reset. |

## Acceptance Criteria

### AC-1 Sessions list
1. On opening, sessions are requested through the request boundary.
2. Each row shows title, status, and start date/time.
3. Loading indicator is visible while the request is pending.
4. On failure, an understandable error message and `Retry` are shown; retry re-requests and, on success, shows the list.
5. On a successful empty response, an empty message is shown.

### AC-2 Status filter
1. Filter offers `All` plus exactly one status option; `All` is default.
2. Selecting the status shows only matching sessions; selecting `All` restores the full list.
3. A filter with no matches shows an empty-result message.

### AC-3 Create form
1. A visible control opens the create form.
2. Title outside trimmed 3–80 chars → specific message, no request sent.
3. Missing or non-future date/time → specific message, no request sent.
4. During a pending create request, exactly one request is sent regardless of repeated submit attempts.
5. On success the new session is visible in the list without reload, with the trimmed title.
6. On failure an error message is shown, values are kept, resubmission is possible.

### AC-4 Mock boundary
1. UI uses a request module performing HTTP-style requests; mocks are served behind it and can be replaced by a real backend without UI changes.
2. No backend service is implemented.
3. The list error state can be triggered on demand in the mock (needed to verify AC-1.4).

### AC-5 Essential test
1. At least one behavior-level automated test (user-level interactions, not implementation details) covers filtering or successful creation and runs via an npm script.

### AC-6 Manual check
1. App is started with `npm run dev`; list → filter → create is exercised once in a browser; the actual observation is recorded in `workflow-log.md`.

## Constraints

- Use the existing framework (React + TypeScript + Vite), npm, and existing scripts; follow repository conventions.
- Use an existing mock mechanism; none exists, so MSW or another conventional HTTP mock is acceptable.
- No backend service.
- Do not rewrite unrelated code or configuration; no features outside the required flow.
- Report incomplete behavior honestly; do not claim unperformed checks.

## Non-Goals

Session details/drawers/deep links, search, multiple filters, pagination, editing/deleting sessions, full API contract or scenario matrix, desktop/mobile screenshot sets, exhaustive responsive/accessibility validation, full test coverage, CI/deployment/public URL, strict TypeScript migration, unrelated refactoring, persistence across page reload.

## Assumptions (to confirm or override)

- A1. Statuses are a small fixed set such as `scheduled`, `completed`, `cancelled`; the single filter option is `scheduled`.
- A2. A newly created session gets status `scheduled`.
- A3. Date/time is entered and displayed in the browser's local time zone and exchanged as ISO 8601 strings.
- A4. List is ordered by start date/time ascending; a new session is placed by that order.
- A5. Basic accessibility: labelled inputs, field-linked validation messages, keyboard-operable controls. No formal audit.
- A6. English-only UI; no localization.
- A7. Mock data is in memory; reload resets it.
- A8. The create form validates on submit; live validation while typing is optional.
- A9. The Vite starter content in `src/App.tsx` is replaced by the workspace.

## Open Questions / Decisions Requiring Human Authority

| # | Question | Owner |
| --- | --- | --- |
| Q1 | Which test stack to add? No runner exists; conventional for Vite is Vitest + React Testing Library + jsdom. New dev dependencies need approval. | Developer → `architect` |
| Q2 | Mock mechanism: MSW (brief's suggestion, requires a worker file in `public/`) vs. a hand-written fetch mock. | Developer → `architect` / `api-integration` |
| Q3 | Confirm status values and the single filter status (A1, A2). | Developer (product) |
| Q4 | Provisional request/response shapes for list and create (mock-only). | `api-integration` |
| Q5 | Form presentation: inline panel vs. modal dialog. | `ui-designer` (minimal default acceptable) |
| Q6 | Should the list refetch after create, or append the server-returned session locally? Either satisfies AC-3.5. | `architect` |

## Specialist Gaps

- **Architecture** (`architect`): test stack, mock mechanism, request/state ownership.
- **API contract** (`api-integration`): provisional session model and endpoints.
- **Visual direction** (`ui-designer`): optional for onboarding; minimal defaults acceptable.

## Readiness

**Ready with assumptions.** Product behavior is well defined. Remaining blockers are technical decisions (Q1, Q2 — adding dependencies) owned by `architect`, plus confirmation of status values (Q3).
