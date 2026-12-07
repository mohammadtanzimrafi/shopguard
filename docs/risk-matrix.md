# Risk matrix

Two registers: **product risks** (what can go wrong in the shop, scored per user story) decide where tests go;
**project risks** (what can go wrong in building and running ShopGuard) decide how the work is run.

Scores are Likelihood × Impact, each 1 to 5. The source of the product scores is the table in
[requirements.md](requirements.md); this page arranges them and states the mitigation.

## Product risk matrix

Rows are likelihood, columns impact. Cells list story IDs. **Bold** cells score 15 or more.

| L \ I         | 1 Negligible | 2 Minor | 3 Moderate                        | 4 Major                                                              | 5 Severe                              |
| ------------- | ------------ | ------- | --------------------------------- | -------------------------------------------------------------------- | ------------------------------------- |
| 5 Almost sure |              |         |                                   |                                                                      | **US-26**                             |
| 4 Likely      |              |         | US-34                             | **US-10, US-11, US-13, US-14, US-30, US-39**                         | **US-02, US-17, US-27, US-28, US-29** |
| 3 Possible    |              | US-36   | US-03, US-09, US-21, US-38, US-40 | US-06, US-12, US-15, US-16, US-18, US-19, US-23, US-33, US-35, US-37 | **US-01, US-04, US-05, US-20, US-24** |
| 2 Unlikely    |              | US-08   | US-07, US-22, US-31, US-32        | US-25                                                                |                                       |
| 1 Rare        |              |         |                                   |                                                                      |                                       |

Distribution: 17 high (15 to 25), 16 medium (9 to 12), 7 low (8 or less).

## High risks and their mitigation

Goal GL1: every story scoring 15 or more is automated at API **and** UI level. `npm run rtm -- --check` (run in the PR gate) fails when
one is not. Paths are relative to `targets/juice-shop/` unless they start with `suites/`.

| Story | Risk | Why it scores high                                                                  | API layer                                                            | UI layer                                              | Other layers                       |
| ----- | ---- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------- |
| US-26 | 25   | Basket ids are sequential; exploration found read and write IDOR                    | `tests/api/access-control.spec.ts`                                   | `tests/e2e/` access journey                           | ZAP API scan                       |
| US-02 | 20   | Every journey depends on it; a broken login blocks all customers                    | `tests/api/auth.spec.ts`                                             | `tests/e2e/` account journey                          | generic smoke, keyboard (US-35)    |
| US-17 | 20   | Money changes hands; many inputs combine (decision table)                           | `tests/api/checkout.spec.ts`                                         | `tests/e2e/` checkout variants                        | 5 device projects nightly          |
| US-27 | 20   | Addresses and cards are personal and payment data                                   | `tests/api/access-control.spec.ts`                                   | `tests/e2e/` access journey                           |                                    |
| US-28 | 20   | User and order data exposed by sequential ids                                       | `tests/api/access-control.spec.ts`                                   | `tests/e2e/` access journey                           |                                    |
| US-29 | 20   | Admin functions reachable by customers and guests (JS-017, JS-018)                  | `tests/api/access-control.spec.ts`, `tests/api/registration.spec.ts` | `tests/e2e/` admin access                             | ZAP API scan                       |
| US-10 | 16   | Most-used write path; v20 rewrote the basket for guest baskets                      | `tests/api/basket.spec.ts`                                           | `tests/e2e/` basket journey, `tests/component/` badge | k6 basket flow                     |
| US-11 | 16   | Totals must stay consistent with quantity                                           | `tests/api/basket.spec.ts`                                           | `tests/e2e/` basket journey                           |                                    |
| US-13 | 16   | New in v20; merge logic runs at login                                               | `tests/api/basket.spec.ts`                                           | `tests/e2e/` guest-merge journey                      |                                    |
| US-14 | 16   | Boundary values found unvalidated (JS-005, JS-006)                                  | `tests/api/basket.spec.ts` (0, 1, limit, limit + 1)                  | `tests/component/` quantity controls                  |                                    |
| US-30 | 16   | Secrets found in four responses (JS-007, JS-009, JS-019, JS-021)                    | `tests/api/data-exposure.spec.ts`                                    | password-change journey asserts no hash in UI traffic | ZAP passive rules                  |
| US-39 | 16   | Headers missing on every response (JS-014 to JS-016)                                | `suites/generic/headers/`                                            | ZAP baseline crawls the UI                            | ZAP baseline and API scans nightly |
| US-01 | 15   | Entry to every customer journey                                                     | `tests/api/registration.spec.ts`                                     | `tests/e2e/` account journey                          |                                    |
| US-04 | 15   | Account takeover path (JS-008)                                                      | `tests/api/auth.spec.ts`                                             | `tests/e2e/` password-change journey                  |                                    |
| US-05 | 15   | Account takeover path; question lookup is public; UI fails for `+` e-mails (JS-022) | `tests/api/auth.spec.ts`                                             | `tests/e2e/` reset journey                            |                                    |
| US-20 | 15   | The customer's proof of purchase                                                    | `tests/api/checkout.spec.ts`                                         | `tests/e2e/` checkout variants                        |                                    |
| US-24 | 15   | Admin page guarded only by the role in the token                                    | `tests/api/access-control.spec.ts`                                   | `tests/e2e/` admin access                             |                                    |

The e2e and component paths are the planned spec folders; the generated [RTM](rtm.md) shows the actual test titles.

## Medium and low risks

Medium risks (9 to 12) get at least one automated test at the cheapest layer that proves them, usually API for rules
and generic suites for page health, accessibility and performance. Low risks (8 or less) get one smoke-level check or
a manual case.

## Project risk register

From the [project plan](test-plan.md#13-risks-and-contingencies). Reviewed at every phase gate.

| ID  | Risk                                                                   | L   | I   | Score | Mitigation                                                                                                                                   | Act when                                    |
| --- | ---------------------------------------------------------------------- | --- | --- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| R1  | A Juice Shop release changes markup or endpoints                       | 4   | 4   | 16    | Version and digest pin in `sut.json`; user-facing locators; upgrades only through reviewed Renovate PRs (`app-upgrade` label, no auto-merge) | An upgrade PR fails                         |
| R2  | Available time drops below 10 hours a week                             | 3   | 4   | 12    | MoSCoW priorities; Should and Could items move to P8 at each gate                                                                            | A gate slips by more than one week          |
| R3  | Scope creep                                                            | 3   | 3   | 9     | The feature list is the scope; new ideas go to P8 by default                                                                                 | A new idea appears mid-phase                |
| R4  | PrestaShop is too heavy or slow for CI                                 | 3   | 3   | 9     | Generic suites nightly only; one journey; Flashlight image if needed                                                                         | Stack start-up over 3 minutes in CI         |
| R5  | Juice Shop's planted flaws cause noisy failures                        | 4   | 2   | 8     | `knownDefect()` with bug-report links; known ZAP findings in `security/zap/rules.tsv`                                                        | The same failure is reported twice          |
| R6  | CI runner speed varies and skews performance numbers                   | 4   | 2   | 8     | CI numbers read as trends only; one documented local reference run                                                                           | p95 moves more than 30% with no code change |
| R7  | Visual baselines differ across operating systems                       | 3   | 2   | 6     | Baselines generated only in the Playwright image by `snapshots.yml`; local runs skip visual unless on Linux                                  | A diff appears that nobody can see by eye   |
| R8  | A third-party tool changes terms or free tier (Qase, chat webhooks)    | 2   | 2   | 4     | Reporters are optional and switch off without their secret                                                                                   | A free-tier limit is hit                    |
| R9  | A load or security tool is pointed at a system ShopGuard does not host | 1   | 5   | 5     | `assertAllowedHost` refuses hosts outside `heavyToolHosts`; ethics note in README                                                            | Any new target is added                     |
