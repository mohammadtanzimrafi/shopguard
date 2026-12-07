# Flaky tests

A flaky test fails and then passes on retry in the same run. Policy (budget, quarantine, release) is in the
[test strategy](test-strategy.md#flaky-tests); this page is the working log of root causes and fixes.

## Finding them

```bash
npm test                          # writes reports/functional.json through the summary reporter
npm run flaky                     # lists flaky tests and the flaky rate (also written to the CI job summary)
npx playwright test path/to/spec.ts --repeat-each=10 --workers=4   # reproduce: repeat under parallel load
```

- The dashboard's flaky-rate card shows the trend; the budget is 2% of tests per week
  (`thresholds/functional.json`).
- Open the trace of the failed attempt (`npx playwright show-trace <trace.zip>` or the HTML report) and compare it
  with the passing retry: the first divergent action is usually the cause.
- Run with `--workers=1` once. If the failure disappears, suspect shared state between tests, not timing.

## Quarantine

```ts
test('basket badge counts items', meta({ story: 'US-10', tags: ['@component', '@quarantine'] }), async () => { … });
```

A `@quarantine` test runs only in the `quarantine` project (`npm run test:quarantine`), which no gate depends on.
Open an issue for it, link the issue in the test's annotation, and fix, rewrite or delete it within two weeks.

## Common causes and the fix that holds

| Symptom                                     | Usual cause                                              | Fix                                                                                                     |
| ------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Passes alone, fails in parallel             | Shared account or record                                 | Persona fixtures and `seed`; never a hard-coded user ([ADR-004](adr/ADR-004-worker-scoped-accounts.md)) |
| Fails on the first action after navigation  | Acting before the app finished rendering                 | Wait for a user-visible ready state: `await expect(page.getByRole(…)).toBeVisible()`                    |
| A click "is intercepted by another element" | Overlay, label or toast on top of the target             | Dismiss the overlay through state (`ui.cookies`), or act on the control the user would use              |
| Assertion sees the old value                | Non-retrying assertion (`expect(await x.textContent())`) | Web-first assertion: `await expect(locator).toHaveText(…)`                                              |
| Snapshot differs by a few pixels            | Animation, caret, toast, font rendering                  | `animations: 'disabled'`, masks, `transientSelectors`, Linux-only baselines                             |
| Fails only in CI                            | Slower runner, shorter timeouts                          | The `ci` profile's longer timeouts; never `waitForTimeout`                                              |

## Root-cause log

Each entry: what was seen, why, what fixed it, and how the fix was proven. Newest first.

### FT-004 Accessibility scan of the basket reported different results between runs

- **Seen:** axe on `/#/basket` sometimes reported no `button-name` violation, sometimes three.
- **Cause:** the scan started when the page's ready element (`#checkoutButton`) appeared, but the basket rows, which
  hold the icon buttons, render after the basket request returns. Early scans saw an empty table.
- **Fix:** scan only after the rows are visible, and arrange at least one basket item through the API so the rows
  exist. Pages whose content loads asynchronously need a `ready` selector for that content, not for the frame.
- **Proof:** repeated scans after the change report the same violations every time.

### FT-003 Security-question dropdown on the registration page did not open

- **Seen:** the register journey failed at random on "Security question" with a timeout.
- **Cause:** the Material select opens only after `/api/SecurityQuestions` has answered; pressing Space before
  that is a no-op. Clicking the select instead was intercepted by its floating label.
- **Fix:** the page object waits for the `/api/SecurityQuestions` response before opening the select with the
  keyboard, then picks the option by its accessible name.
- **Proof:** 10 repeated runs with 4 workers, no failure.

### FT-002 Table rows not found on the order-history and address pages

- **Seen:** `locator('mat-row, tr')` timed out on one engine and passed on retry.
- **Cause:** a CSS selector tied to Material's internal markup, which differs between table modes, raced with
  rendering.
- **Fix:** `page.getByRole('row')`: user-facing, stable across Material versions, and auto-waiting.
- **Proof:** passes on Chromium, Firefox and WebKit with `--repeat-each=10`.

### FT-001 Basket and order tests overwrote each other (plan gap G1)

- **Seen:** basket counts off by one or two, orders containing products the test never added, only with several
  workers.
- **Cause:** every worker used the same logged-in user from one storage-state file.
- **Fix:** worker-scoped customers created through the API, one session per persona per worker
  ([ADR-004](adr/ADR-004-worker-scoped-accounts.md)); `freshCustomer()` for tests that change the account itself.
- **Proof:** a 4-worker run logs 4 distinct customers; the API suite passes with `--repeat-each=10`.

## Entry template

```markdown
### FT-0NN Short description

- **Seen:** symptom, project, how often (link to the run).
- **Cause:** the root cause, proven with the trace.
- **Fix:** what changed (link to the PR).
- **Proof:** the repeated run that shows it holds.
```
