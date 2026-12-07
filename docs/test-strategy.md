# Test strategy

How ShopGuard decides what to test, at which layer, with which data, and when a result counts. The
[test plan](test-plan.md) applies this strategy to the current scope and schedule.

## Principles

1. **The core knows no app.** Everything app-specific lives in a target pack under `targets/<id>/`.
2. **Arrange through the API, assert where the risk is.** Users, baskets, addresses and cards are created by API; the
   browser drives only the behaviour under test.
3. **Each worker owns its data.** No shared mutable account, ever ([ADR-004](adr/ADR-004-worker-scoped-accounts.md)).
4. **Config is typed and checked at start.** A bad setting stops the run before the first test.
5. **Pinned and containerised.** App by digest, browsers by Playwright version, actions by commit SHA.
6. **Shallow on PR, deep at night.**
7. **Machine-readable first.** Every runner writes JSON; reports and the dashboard are built from it.
8. **Safe by default.** Load and active security tools run only against allow-listed hosts.

## Test levels

```text
            ┌──────────────┐  Visual (2 projects, masked)            nightly
            │   e2e  ~30   │  UI journeys on 5 device profiles      main + nightly
          ┌─┴──────────────┴─┐
          │ component  ~15    │  one widget, data arranged by API     main
        ┌─┴──────────────────┴─┐
        │   generic suites      │  smoke, links, headers, a11y on      PR (smoke) + nightly
        │                       │  every declared page of any target
      ┌─┴───────────────────────┴─┐
      │        API  ~90            │  business rules, access control,   PR
      │                            │  boundaries, schema on every reply
      └────────────────────────────┘
   Non-functional side runners: k6 (load), Lighthouse CI (page speed), ZAP (security), resilience (route mocks)
```

| Level         | What it proves                                                                    | Where                                                                                              | Tag                                |
| ------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------- |
| API           | Business rules, validation, auth, cross-user access, data exposure                | `targets/<id>/tests/api/`                                                                          | `@api`                             |
| Component     | One UI widget in a real page: search results, basket badge, form validation       | `targets/<id>/tests/component/`                                                                    | `@component`                       |
| E2E           | A user journey across pages                                                       | `targets/<id>/tests/e2e/`                                                                          | `@e2e`                             |
| Generic       | Page health, links, security headers, accessibility, visual layout for any target | `suites/generic/`                                                                                  | `@generic` plus `@a11y`, `@visual` |
| Resilience    | Behaviour when APIs fail, time out or the network is slow or offline              | `targets/<id>/tests/resilience/` (`page.route()`)                                                  | `@resilience`                      |
| Accessibility | WCAG 2.2 AA rules (axe, baseline ratchet) and keyboard-only use                   | `suites/generic/a11y/`, `targets/<id>/tests/a11y/`                                                 | `@a11y`                            |
| Performance   | API latency under load; page-load budgets                                         | `perf/k6/`, `targets/<id>/perf/k6/`, `perf/lighthouse/`                                            | (runner scripts)                   |
| Security      | Passive and API scans; headers; manual OWASP cases                                | `security/zap/`, `suites/generic/headers/`, [manual checklist](security/manual-owasp-checklist.md) | `@security`                        |

**Choosing the level.** A rule that the server must enforce is tested at API level, even when the UI also enforces
it, because the UI is only one client (see [JS-010](bugs/JS-010-registration-server-validation.md)). A UI test exists
when the risk is in the browser: navigation, rendering, state across pages, device layout. Risk-15+ stories need
both (goal GL1).

Every test also carries `@smoke` or `@regression` (or a non-functional tag). `@smoke` marks the few tests that prove
the app is usable at all; they run on every PR.

## Design techniques

| Technique                | Where it is used                                                              |
| ------------------------ | ----------------------------------------------------------------------------- |
| Equivalence partitioning | Search terms (match, no match, special characters); personas                  |
| Boundary value analysis  | Basket quantity: 0, 1, per-user limit, limit + 1, negative                    |
| Decision table           | Checkout: payment (card or wallet) × delivery method × address (saved or new) |
| State transition         | Basket: guest → logged-in merge; order: placed → tracked; session: in → out   |
| Error guessing           | Duplicate item, empty-basket checkout, missing parameters, wrong HTTP method  |
| Role matrix              | guest, customer, second customer, admin against every protected resource      |
| Exploratory charters     | Four 45-minute sessions in P0; new charters after each upgrade                |

## Personas and test data

| Persona     | Account                                                                | Created                                | Mutable   |
| ----------- | ---------------------------------------------------------------------- | -------------------------------------- | --------- |
| `guest`     | none; starts with the pack's base cookies (banners dismissed, English) | per test                               | n/a       |
| `customer`  | `sg+<runId>-w<worker>-1@shopguard.test`                                | by API, once per worker, lazily        | yes       |
| `customerB` | `sg+<runId>-w<worker>-2@shopguard.test`, for cross-user tests          | by API, once per worker, lazily        | yes       |
| `admin`     | the target's seeded admin, password from `SG_ADMIN_PASSWORD`           | signed in once per run in global setup | read-only |

- `shopguard.test` is a reserved test domain: mail to it can never reach a person.
- Sessions are kept in memory and written to `.auth/<persona>-w<worker>.json` (git-ignored) for debugging.
- Tests that change the account itself (password change, reset) use `freshCustomer()`, so the worker's customer stays
  usable for the next test.
- Records are built by factories (`defineFactory`, Faker) and created through the `seed` fixture, which registers each
  record with the cleanup registry. After the test, the registry deletes them in reverse order through the API; a
  failed delete becomes a `cleanup-failed` annotation, not a test failure.
- Payment data is test data only: the card number is the public Visa test number `4111111111111111`.
- Nothing is shared between workers, so tests run in any order, in parallel, with `fullyParallel` on.

The environment itself is disposable: CI starts a fresh container per job; locally `npm run env:reset` recreates it.
Reset before a run you want to keep (a full run, a performance run): every run leaves its test accounts behind, and
Juice Shop's search and administration pages slow down with each account (see the
[performance report](reports/performance-report.md), finding 1). With about 680 accounts the administration page
needed more than the 30 s test timeout in Firefox.

## Known defects

A known defect is a bug that exists in the pinned app and is either planted on purpose (Juice Shop) or not yet fixed
upstream. The rule:

1. The test asserts the **correct** behaviour.
2. It calls `knownDefect(DEFECTS.<name>)`, which adds an `issue` annotation with the bug report link and marks the
   test as an expected failure (`test.fail()`).
3. The run stays green while the defect exists and turns red when the behaviour changes, so an upgrade that fixes or
   alters it is noticed and the marker removed.
4. Generic suites look defects up by key (`findKnownDefect(target, 'headers:referrer-policy')`), so a pack can declare
   which generic findings are known without changing the suite.

Each known defect has a bug report in [docs/bugs/](bugs/README.md) and the lifecycle state **Known (by design)**.
Known defects are counted separately in `run-summary.json` (`functional.knownDefects`), never as passes or failures.

## Flaky tests

- **Definition.** A test that failed and then passed on retry in the same run (Playwright outcome `flaky`).
- **Budget.** Flaky rate under 2% of tests per week (`thresholds/functional.json`, `maxFlakyRate: 0.02`). The nightly
  run fails its functional gate above that.
- **Detection.** `npm run flaky` lists flaky tests from `reports/functional.json` in the job summary; the dashboard
  shows the rate as a trend.
- **Quarantine.** A test that is flaky twice in a week gets the `@quarantine` tag. Quarantined tests run only in the
  `quarantine` project, which no gate depends on, and stay visible in the report.
- **Release.** A quarantined test returns to its project after the root cause is fixed and it passes 10 repeated runs
  (`npx playwright test --repeat-each=10 <file>`).
- **Weekly review.** Each quarantined test is fixed, rewritten or deleted within two weeks. Root causes and fixes are
  recorded in [flaky-tests.md](flaky-tests.md).

Hard waits are banned by lint (`playwright/no-wait-for-timeout`); assertions are web-first (`await expect(locator)…`).

## Environments and profiles

The profile sets retries, workers, timeouts, evidence and reporters. Choose it with `SG_PROFILE`; CI defaults to `ci`.

| Profile   | Workers | Retries | Test timeout | Evidence                                  | Reporters                                      |
| --------- | ------- | ------- | ------------ | ----------------------------------------- | ---------------------------------------------- |
| `local`   | 50%     | 0       | 30 s         | trace on failure                          | list, HTML, summary                            |
| `ci`      | 4       | 1       | 45 s         | trace, video and sanitised HAR on failure | blob, GitHub, Allure, summary, Qase (if token) |
| `nightly` | 4       | 2       | 60 s         | trace, video and sanitised HAR on failure | blob, GitHub, Allure, summary, Qase (if token) |

| Environment | Where                            | Runs                                                                 | Data                |
| ----------- | -------------------------------- | -------------------------------------------------------------------- | ------------------- |
| Local       | Docker Compose on 127.0.0.1      | anything, while writing tests                                        | `npm run env:reset` |
| PR          | GitHub Actions, app as a service | lint, typecheck, unit, API, `@smoke` on Chromium, generic smoke      | fresh container     |
| Main        | GitHub Actions, 3 shards         | functional suite on Chromium, Firefox, WebKit                        | fresh container     |
| Nightly     | GitHub Actions, 21:00 UTC        | all 5 device projects, a11y, visual, k6, Lighthouse, ZAP, resilience | fresh container     |
| Compare     | GitHub Actions, upgrade PR       | API, Chromium, links and a11y on the pinned and the candidate app    | fresh containers    |

Browser matrix: PR runs Desktop Chromium; main adds Firefox and WebKit; nightly adds the emulated Pixel 7 and
iPhone 14.

## Entry and exit criteria

**Entry (a run starts only if):**

- Config validates against the Zod schema (`ConfigError` otherwise).
- The app answers its health path within 120 s.
- The app reports the pinned version (`sut.json`), unless `SG_CHECK_VERSION=false`. A comparison run overrides `SG_SUT_TAG` and `SG_SUT_DIGEST`, and the expected
  version follows the tag.
- The admin session can be created.

**Exit (a pipeline passes only if):**

| Gate    | Criteria                                                                                                                                                                                                                                  |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR      | Lint, format, typecheck, unit tests, RTM check and secret scan pass; zero failed tests outside `@quarantine`                                                                                                                              |
| Main    | Zero failed tests outside `@quarantine` on three engines                                                                                                                                                                                  |
| Nightly | Every threshold in `thresholds/` holds: 0 failed, flaky rate < 2%, 0 new a11y violations, 0 visual diffs, search p95 < 800 ms, errors < 1%, LCP < 2.5 s, 0 high ZAP alerts, 0 untriaged alerts. A breach opens or updates a GitHub Issue. |
| Release | Seven consecutive green nightly runs; every risk-15+ story covered at API and UI level                                                                                                                                                    |

## Definition of done for a test

- Traces to a story ID (and a Qase case ID where one exists) through `meta()`.
- Independent: own data, any order, any worker.
- Uses persona fixtures and factories, never hard-coded users.
- No hard waits; web-first assertions only; no `expect` inside page objects.
- API responses schema-checked (the typed clients do this).
- Tagged `@smoke`, `@regression` or a non-functional tag.
- Passes 10 repeated runs locally before merge.
- Reviewed through a PR.
