# Training Sessions Workspace

TASK-001 · Frontend Accelerator Basic Onboarding · Internal review

Trainers can browse training sessions, filter by status and schedule a new session. The app uses React, TypeScript and Vite. Mock Service Worker (MSW) handles requests in development, so the demo runs without a backend, API keys or a Claude Code account.

## Run locally

Use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173/). Use the development server for the walkthrough. The production build expects a real API at `/api/sessions`, so `npm run preview` will not serve the mock data.

## Five-minute walkthrough

1. Open the app. **All** shows four sample sessions after loading. **Scheduled** shows two.
2. Select **New Session**. Try a two-character title and a past date. Both fields should display validation messages.
3. Enter a title of 3–80 characters after trimming and a future date and time in your local time zone. Select **Create Session**. The new session appears immediately as **Scheduled**. Switch to **All** to see all five sessions.
4. Open `/?mock=list-error` on the same development server. The first list request fails and creation is disabled. Select **Retry** to restore the list and enable creation.

The mock stores sessions in memory. Reloading the page resets the sample data.

## Automated checks

| Command | Coverage |
| --- | --- |
| `npm test` | Vitest, React Testing Library and jsdom. Covers the main flow, validation, duplicate submissions and recovery. |
| `npm run lint` | Oxlint checks the project. |
| `npm run build` | TypeScript project checks and the Vite production build. |

The [final verification](tasks/TASK-001/verification.md) recorded 20 passing tests and successful lint and build commands in the working repository.

## Review evidence

| Document | Contents |
| --- | --- |
| [Task](tasks/TASK-001/TASK.md) | Original scope and constraints |
| [Requirements](tasks/TASK-001/requirements.md) | Acceptance criteria and assumptions |
| [Implementation plan](tasks/TASK-001/implementation-plan.md) | Files, data flow and test strategy |
| [Workflow log](tasks/TASK-001/workflow-log.md) | Prompts, decisions, manual observation and accepted limitations |
| [Final review](tasks/TASK-001/review.md) | Reassessment of all seven [initial findings](tasks/TASK-001/review-initial.md) |
| [Final verification](tasks/TASK-001/verification.md) | Successful re-run after restoring dependencies following the [initial timeout](tasks/TASK-001/verification-initial.md) |

The reports describe the working tree at the time each check ran, before the submission commit. The two accepted keyboard issues concern focus moving after a create request and the missing focus outline on the Sessions heading after Retry.

## Repository layout

- `src/sessions/` contains the workspace, form, list, status filter, state, validation and tests.
- `src/api/` contains the HTTP client. `src/mocks/` contains the sample data and MSW handlers.
- `src/test/` sets up the test environment. Keep `public/mockServiceWorker.js` in the checkout for the browser demo.
- `.agents/`, `.claude/`, `.codex/`, `.frontend-accelerator/`, `rulesets/` and `toolchain/` contain the internal Accelerator tooling. Review project hooks before trusting them in a development assistant.
