I've read the diff, the current source and tests, and the task records. Below is the re-review.

# Re-review of TASK-001 fixes: PASS

None of the seven original findings is still open: six are fixed, and finding 6 is fixed in code but not yet tested on a real device. I found no new blocking or should-fix defects. Two low, optional issues remain. Your tests have not yet passed in this working tree.

## Remaining defects and regressions (by severity)

No high or medium issues.

**Low 1 — Focus moves even when you have already moved it yourself (side effect of the finding 5 fix).**
- `CreateSessionForm.tsx:82-86` always moves focus to the submit button after a failed create.
- `SessionsWorkspace.tsx:64-69` always moves focus to "New Session" after a successful create.
- While the request is pending, the Title and date fields (`CreateSessionForm.tsx:104-117`, `127-137`) and the status filter (`SessionsWorkspace.tsx:112`) stay usable.
- **Scenario:** you submit, then click back into Title to fix a typo while the request is pending. The request fails, and focus jumps to the submit button in the middle of your edit. The same happens with the filter radios when the create succeeds.
- **Possible fix:** only move focus when it has actually been lost (it is on `document.body`, or on the button that was disabled).

**Low 2 — The Sessions heading shows no focus outline after Retry.**
- `App.css:277-279` sets `outline: none` on the focused heading (`tabIndex={-1}`, `SessionsWorkspace.tsx:109`).
- The shared web interface guidelines flag `outline: none` without a visible replacement.
- After Retry, a sighted keyboard user can't see where focus went. The next Tab correctly reaches the filter.
- This is common practice for headings that receive focus from code, so it is optional.

## Original findings 1–7

**1. Created session lost or hidden during loading or a list error: fixed**
- **Code:**
  - "New Session" is disabled unless the list has loaded and no create is pending (`SessionsWorkspace.tsx:39`, `91`).
  - After a successful load, the only way back to loading is Retry, which appears only in the error state (`SessionsWorkspace.tsx:121-127`, `useSessions.ts:97-100`).
  - So no session can be created during a load, and no load can overwrite a created session. Both original scenarios are now impossible.
- **Test:** `SessionsWorkspace.test.tsx:239-264` checks that the button is disabled while loading, on error and during Retry, and enabled after success.
- **Recorded evidence:** in Chrome, "New Session" was disabled on error and during Retry (`workflow-log.md:135`).

**2. Tests didn't prove the title is trimmed: fixed**
- **Test:**
  - `SessionsWorkspace.test.tsx:57-58` adds an exact-match option that turns off the default whitespace trimming in text queries.
  - `:99-102` checks the exact displayed text and the POST body `{ title: 'Team kickoff' }`, recorded by `:46-55`. The request then still goes to the default handler.
  - `:192` and `:199-203` apply the same checks to the "Retry me" resubmission.
- **Recorded evidence:** Chrome showed "Review check" without surrounding spaces (`workflow-log.md:135`).

**3. "New Session" could unmount the form during a pending create: fixed**
- **Code:**
  - `SessionsWorkspace.tsx:55` marks the create as pending before the request.
  - `:59-61` clears that flag on failure. `:64-68` clears it, adds the session and closes the form in one synchronous update on success.
  - The button is disabled through `:39` and `:91`.
- **Test:** `SessionsWorkspace.test.tsx:206-237` clicks the disabled button, checks the form is still there, then checks the error appears, the values are kept and the button is re-enabled.
- **Recorded evidence:** Chrome showed all three buttons disabled during a create (`workflow-log.md:135`).

**4. Live region wrapped the whole list: fixed**
- **Code:**
  - `SessionsWorkspace.tsx:117` removes `aria-live` from the list container.
  - `:114-116` adds a short hidden status message built at `:42-47`, such as "Showing 4 sessions."
  - The error alert at `:122` is no longer inside another live region.
- **Test:**
  - `SessionsWorkspace.test.tsx:251` checks the alert isn't nested in another live region.
  - `:266-275` checks the list is outside any live region and the count changes from 4 to 2 when you filter.
- **Recorded evidence:** the status text changed from four to five sessions after a create (`workflow-log.md:135`).
- **Not tested:** no screen reader was used.

**5. Focus was lost after Retry and after a failed submit: fixed (see Low 1)**
- **Code:**
  - Retry: `SessionsWorkspace.tsx:72-76` moves focus to the heading (`:109`) before the Retry button disappears.
  - Failed submit: `CreateSessionForm.tsx:82-86` re-enables the button synchronously, then focuses it (ref at `:36`, `:151`).
  - Successful create: `SessionsWorkspace.tsx:69` returns focus to "New Session".
- **Test:** `SessionsWorkspace.test.tsx:258`, `:196`, `:234` and `:105` cover these four cases.
- **Recorded evidence:**
  - In Chrome, focus moved to Sessions after Retry and back to "New Session" after a create.
  - Focus after a failed submit was not checked in a browser; only jsdom covers it.

**6. Safe-area padding dropped on narrow screens: fixed in code, not checked on a device**
- **Code:**
  - `App.css:9-10` and `:15-16` now keep `max(minimum, env(safe-area-inset-*))` on all four sides at both screen sizes.
  - `index.html:6` adds `viewport-fit=cover`. Without it, the insets resolve to 0. Zooming is still allowed.
- **Recorded evidence:**
  - No horizontal overflow at 375px in Chrome, but that check was made before the final viewport change.
  - No notched device was used (`workflow-log.md:136`).

**7. Fast Refresh could drop added sessions (dev only): fixed (only tested with `<Activity>`)**
- **Code:**
  - `useSessions.ts:42-49` returns early when the effect re-runs for a load that has already finished.
  - `:76` and `:83` mark the load as finished only when its result is actually applied.
  - The StrictMode request sharing (`:52-59`) is unchanged.
  - Retry still starts a new request, because it increments `requestId`.
- **Test:**
  - `SessionsWorkspace.test.tsx:277-319` hides and shows the component with `<Activity>`, then checks the created session is still there and only one list request was sent.
  - I traced the old code: the effect would have re-applied the stale list within the same tick, so this test is a real regression test.
- **Not tested:** no live Fast Refresh was run (`workflow-log.md:136`).

## Evidence

**Code I read:**
- `tasks/TASK-001/recheck-rCTmGv.local`, covering six files: `src/App.css`, `src/sessions/CreateSessionForm.tsx`, `src/sessions/SessionsWorkspace.tsx`, `src/sessions/SessionsWorkspace.test.tsx`, `src/sessions/useSessions.ts`, `index.html`.
- The current versions of all six files, plus `TASK.md`, `requirements.md`, `review.md` and `workflow-log.md`.
- Rules applied:
  - `rulesets/common/code-reviewer/rules/evidence-first-review.md`
  - `rulesets/common/shared/web-interface-guidelines/command.md`
  - the React reviewer and coder rule indexes (`rulesets/framework/code-reviewer/INDEX.md`, `rulesets/framework/coder/INDEX.md`)
  - The project ruleset has no reviewer section.
- The `index.html` part of the diff has no `diff -ru` header line, so it looks like it was added separately. Its content matches the current file.

**Recorded test results** (from `workflow-log.md:133-136`; I ran nothing):
- **This working folder:** Vitest timed out before any test ran. The build exited with code 137. Lint printed nothing, but its exit code wasn't captured.
- **Separate local copy:**
  - `npm test` passed 20/20, and `npm run lint` and `npm run build` exited 0.
  - The new tests failed 4 times against the code from before the fixes. The log doesn't say which tests failed, so I can't link those failures to specific findings.

## Remaining gaps
- The tests have never passed in this working tree.
- Your own manual check after the review is still pending (`workflow-log.md:144`).
- Not yet checked:
  - screen reader output
  - focus after a failed submit in a real browser
  - a notched device, and the 375px layout after `viewport-fit=cover`
  - a live Fast Refresh

## Next Step
**Primary:** `/browser-verify` to do the pending manual check: a narrow layout after `viewport-fit=cover`, focus after a failed create (pause the POST), and keyboard focus after Retry. Then record what you observe in `workflow-log.md`. This matters only if you want runtime evidence before marking TASK-001 complete.

**Alternatives:**
- `/coder` limited to Low 1 (move focus only when it was lost), and Low 2 if you want it, each with a focused test. Only worth it if you count these as in scope.
- Accept Low 1 and 2 as known limitations, record them under Completion in `workflow-log.md`, and run the test suite once in this working tree if your environment allows.