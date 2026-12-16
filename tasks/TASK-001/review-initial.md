## Code review: TASK-001 Training Sessions Workspace

**Verdict: NEEDS-CHANGES.** I found one should-fix defect: a session created while the list is in its error or loading state isn't shown, or gets overwritten. The rest are low-severity polish and gaps in test proof.

### Context Summary
The base is the empty Git tree, so all listed files count as additions. I read every in-scope file under `src/` (App, main, index/App CSS, `api/`, `mocks/`, `sessions/`, `test/`), plus `vite.config.ts` and `package.json`. I compared them with `TASK.md`, `requirements.md`, `implementation-plan.md` and `workflow-log.md`, including the light UI and Retry follow-up. I applied the Common evidence-first rules, the Web Interface Guidelines and the React reviewer and coder rules; the project ruleset has no reviewer section. Nothing was written, run or changed in Git.

### Findings (by severity)

**Medium (should fix)**

1. **A created session is lost or hidden when it's created during list loading or a list error.**
   - **Code:** `useSessions.ts:61-66` replaces `sessions` with the fetched array. `useSessions.ts:88-90` adds the new session to whatever is in state. `SessionsWorkspace.tsx:34-38` closes the form after any successful create. `SessionsWorkspace.tsx:47-57` keeps "New Session" available in every list state.
   - **Repro A (deterministic with the mock):** open `/?mock=list-error`, click New Session, enter "React workshop" with a future date, then submit. The POST succeeds and the form closes, but only the error banner remains. The new session isn't in the visible list, which breaks requirement FR-8 / acceptance criterion AC-3.5, and there's no success feedback.
   - **Repro B (timing race, likely with a real backend):** click Retry, then finish a create before the GET returns. If the server read the list before the insert, line 64 overwrites the locally added session and it disappears until the next reload.
   - **Bounded fix direction:** merge the server list with locally added sessions, refetch after a create when the list isn't in the success state, or block creating until the list has loaded. Any of these needs a test.

**Low**

2. **The tests don't prove the trimmed title end to end.** `SessionsWorkspace.test.tsx:75,79` types `"  Team kickoff  "` and then checks `findByText('Team kickoff')`. Testing Library's default text matching trims and collapses whitespace, and the mock handler (`handlers.ts:26-32`) stores whatever it receives. So this test would still pass if the form sent the untrimmed title. Trimming is only proven at the unit level (`validation.test.ts:18-24`). The "Retry me" check at line 173 has the same weakness.
3. **"New Session" can close the form while a create is pending** (`SessionsWorkspace.tsx:47-57`; only Create and Cancel are disabled, `CreateSessionForm.tsx:135-143`).
   - **Repro:** submit, then click New Session before the response arrives. The form unmounts. If the POST fails, `setSubmitError` runs on an unmounted form and the user sees no error.
   - If the user reopens the form and starts typing, a late success calls `closeForm()` and throws away the new input. The reopened form also has a fresh in-flight guard, so a second POST can run alongside the first.
4. **The live region wraps the whole list** (`SessionsWorkspace.tsx:73`, `aria-live="polite"` around `SessionList`). Every filter change can make a screen reader read the entire list. The `role="alert"` block nested inside it at line 78 can be announced twice.
5. **Focus is lost in two places.** Clicking Retry (`SessionsWorkspace.tsx:80`) removes the button when the state switches to loading, so focus falls to `<body>`. The submit button disables during the request (`CreateSessionForm.tsx:135`), and focus isn't moved back to the form or the error after a failure. Keyboard users lose their place both times.
6. **Safe-area padding is dropped on narrow screens.** The media query at `App.css:12-15` sets `padding: 28px 16px 48px`, which overrides the `env(safe-area-inset-*)` padding from `App.css:10` on the very screens that have notches.
7. **Dev only: Fast Refresh can drop added sessions.** `useSessions.ts:41-48` reuses a request that has already finished when the effect re-runs with the same `requestId`. A hot reload after a create would re-apply the old list, because line 64 replaces state.

**Checked and found correct**
- **Validation:** 3–80 characters after trimming, and "must be in the future" checked at submit time (`validation.ts:29-81`).
- **Field errors:** each message is linked to its field with `aria-describedby`, and focus moves to the first invalid field.
- **Duplicate prevention:** a synchronous ref guard plus the disabled button (`CreateSessionForm.tsx:31-71`), covered by the test at lines 121-153.
- **Filter:** `All` plus `Scheduled`, as a labelled radio group with a visible focus ring.
- **Sort and dates:** the list is sorted without mutating state (`toSorted`) and dates use `Intl`.
- **Data boundary:** responses are type-checked, and UI components never import mock data.
- **Mock wiring:** in dev, rendering waits for the mock worker to start.
- **Light theme:** `color-scheme: light` keeps the page light in OS dark mode, and reduced-motion preferences are respected.
- **MSW option:** `onUnhandledFrame` (`main.tsx:11`, `setup.ts:8`) looked like a typo of the plan's `onUnhandledRequest`, but it's a valid option in the installed MSW 3.0.11 (`node_modules/msw/lib/_chunks/shared-options.d.ts:9-14`).
- **StrictMode Retry fix:** the abort is deferred and the pending request is shared (`useSessions.ts:33-81`). This is consistent with React 19 running StrictMode's mount → cleanup → mount synchronously, and with the Chrome observation in the workflow log.

### Evidence
- Files read: every file listed in scope, plus all four task documents and the rulesets: `common/code-reviewer/rules/evidence-first-review.md`, the web-interface-guidelines `command.md`, and the framework code-reviewer and coder indexes.
- Commands: read-only `git status` and file reads, plus a check of the MSW type definitions. No tests, lint, build or browser were run.

### Remaining verification gaps
- **Regression test not shown failing first.** Nothing records the StrictMode test (`SessionsWorkspace.test.tsx:191-224`) failing against the old double-request code. In Node, MSW may never see the aborted request, in which case the test would have passed before the fix too.
- **Tests only ran in a copy.** The workflow log says Vitest and the build timed out in the project directory; the 17 passing tests, lint and build ran in a separate copy. Nobody has run them green in this working tree.
- **Manual check still pending.** The developer's own check after review is still marked pending.
- **Not tested at all:** narrow-screen layout, keyboard-only flow, screen-reader output, and the browser `?mock=list-error` wiring (it was observed manually only).
- **Untested risks:** creating while the list is loading or failed (finding 1), and the create error with focus handling.

### Next Step
**Primary:** `/coder` limited to finding 1 (merge or refetch after create, or block creating until the list loads) and finding 2 (assert the exact trimmed text or the POST body), each with a focused test. Optionally include findings 3–6 if the developer accepts them as in scope. This is only worth doing if the developer agrees finding 1 is in scope for onboarding.

**Alternatives:**
- `/test-generator` to add proof for finding 2 and the gaps above, if no code changes are wanted.
- `/browser-verify` for narrow-screen and keyboard evidence once fixes land.
- If the developer accepts finding 1 as a known limitation, they can record it in `workflow-log.md` and treat the remaining items as non-blocking.