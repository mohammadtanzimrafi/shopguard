# Lab 01 — Run the suites and read the results

**Goal:** start the shop, run the smoke suite, and find your way through every report ShopGuard produces.
**Time:** 45 minutes. **Points:** 10.

## 1. Start the shop

```bash
npm run env:up          # Juice Shop 20.2.0 on http://127.0.0.1:3000, pinned by digest
```

Open `docker/compose.juice-shop.yml` and `targets/juice-shop/sut.json`. Where does the image digest come from, and
why does the port bind to `127.0.0.1` only?

## 2. Run the smoke suite

```bash
npm run test:smoke
```

Watch the console. Global setup waits for the health path, checks the app version against `sut.json` and signs the
admin in. Each worker then logs every account it creates:

```text
[shopguard] worker 0 customer: sg+<runId>-w0-<n>@shopguard.test
```

**Question 1:** how many distinct customers did your run create, and why that number? (Hint: workers × personas
used; see [ADR-004](../adr/ADR-004-worker-scoped-accounts.md).)

## 3. Read the Playwright report

```bash
npm run report:open
```

- Filter by `@api`, then by `@smoke`.
- Open one test and read its annotations: `story`, and for some, `issue`.
- Find a test with an `issue` annotation. It is an **expected failure**: the shop has a known defect and the test
  asserts the correct behaviour. Open the linked file in `docs/bugs/`.

**Question 2:** why does a known defect not turn the run red, and what happens the day Juice Shop fixes it?

## 4. Break something and read the trace

Edit `targets/juice-shop/tests/api/products.spec.ts`: in "a product can be read by its id", change the expected price
in `toMatchObject` to `9.99`. Run only that file:

```bash
npx playwright test targets/juice-shop/tests/api/products.spec.ts --project=api
```

Read the failure message, then revert the change. Now break a browser test the same way in
`targets/juice-shop/tests/e2e/catalogue.spec.ts` (change `toHaveURL(/q=banana/)` to `/q=apple/`), run it with
`--project=chromium`, open the report and click the trace. Find the step that failed and the DOM snapshot at that
moment. Revert.

## 5. Read the machine-readable output

```bash
cat reports/functional.json | head -40     # written by the summary reporter
npm run flaky                              # flaky tests and rate
npm run collect                            # builds reports/run-summary.json
npm run thresholds                         # compares it with thresholds/*.json
```

**Question 3:** which fields of `reports/run-summary.json` are filled after a smoke run, and which stay empty? Which
runner would fill each empty section?

## 6. Trace a story

```bash
npm run rtm
```

Open `docs/rtm.md` and find US-26. Which tests cover it, at which layers?

## Done when

- [ ] Smoke run green; screenshot or paste of the console summary (2 points).
- [ ] Answers to questions 1 to 3, two or three sentences each (2 points each).
- [ ] The trace step that failed in section 4, named (1 point).
- [ ] The tests covering US-26 listed from the RTM (1 point).
- [ ] No changes left in `targets/` (`git status` clean apart from reports) (no points, but required).
