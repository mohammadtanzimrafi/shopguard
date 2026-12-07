# Test plan

Headings follow IEEE 829 / ISO/IEC/IEEE 29119-3, trimmed to what this project needs. The
[test strategy](test-strategy.md) explains the reasoning behind the approach; this plan states scope, schedule and
criteria.

## 1. Identifier and references

| Item       | Value                                                                                                                                              |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plan       | SG-TP-001, version 1.0, 2026-12-07                                                                                                                 |
| Product    | ShopGuard 1.0.0 and the shops it tests                                                                                                             |
| References | [Requirements](requirements.md) · [Risk matrix](risk-matrix.md) · [Strategy](test-strategy.md) · [API notes](api-notes.md) · [ADRs](adr/README.md) |

## 2. Introduction

ShopGuard is an app-agnostic quality-engineering platform for self-hosted web shops. This plan covers testing OWASP
Juice Shop 20.2.0 (primary target, every test type) and PrestaShop (second target, portability proof), over eight
phases (P0 to P7).

## 3. Test items

| Item             | Version                                                   | How it runs                                                         |
| ---------------- | --------------------------------------------------------- | ------------------------------------------------------------------- |
| OWASP Juice Shop | 20.2.0, pinned by digest in `targets/juice-shop/sut.json` | Docker on 127.0.0.1:3000; service container in CI                   |
| PrestaShop       | official image, pinned in `targets/prestashop/sut.json`   | Docker Compose with MySQL, auto-install with demo data              |
| ShopGuard itself | this repository                                           | unit tests (`npm run test:unit`), lint, typecheck, CodeQL, gitleaks |

## 4. Features to be tested

| Area           | Features                                                                                                         | Stories        |
| -------------- | ---------------------------------------------------------------------------------------------------------------- | -------------- |
| Account        | Registration and its rules, login, logout, password change, password reset by security answer                    | US-01 to US-05 |
| Catalogue      | Search, product details, reading and writing reviews                                                             | US-06 to US-09 |
| Basket         | Add, change quantity, remove, guest basket merge on login, quantity rules                                        | US-10 to US-14 |
| Checkout       | Address book, delivery method, card and wallet payment, saved cards, order confirmation                          | US-15 to US-20 |
| After purchase | Order history, order tracking                                                                                    | US-21, US-22   |
| Roles          | Guest, customer, second customer and admin; admin page; cross-user access; admin-only endpoints; secret exposure | US-23 to US-30 |
| Localisation   | English and German: language switch, labels, price format                                                        | US-31, US-32   |
| Non-functional | Page health, WCAG 2.2 AA, keyboard use, visual stability, API load, page speed, security baseline, resilience    | US-33 to US-40 |

## 5. Features not to be tested

- Real payment gateways and e-mail delivery (the apps have none to test).
- Juice Shop's score board and hacking challenges as features, including the v20 AI challenges that need an LLM
  endpoint. Planted vulnerabilities are tested only where they break a shop requirement.
- Languages other than English and German.
- Native mobile apps (possible P8 extension).
- Any load test or active security scan against a system ShopGuard does not host.

## 6. Approach

| Suite         | Approach                                                                                                                                                                                  | Runs in                               |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| API           | Typed clients per resource; Zod schema on every response; positive, negative, boundary, auth (401/403) and error-guessing cases; access control with two customers of the same worker     | PR, main, nightly                     |
| E2E journeys  | Page objects with user-facing locators; data arranged by API; register → order history, checkout decision-table variants, guest merge, admin access, password change and reset            | main (3 engines), nightly (5 devices) |
| Component     | One widget per test: search results count, basket badge, validation messages                                                                                                              | main, nightly                         |
| Generic smoke | Every page in the pack's `pages[]`: ready element, no unexpected console errors                                                                                                           | PR, nightly                           |
| Links         | Same-origin links on every declared page resolve                                                                                                                                          | nightly                               |
| Headers       | Baseline security headers on every declared page                                                                                                                                          | PR (api project), nightly             |
| Accessibility | axe with WCAG 2.0/2.1/2.2 A and AA tags; per-page baseline that may only shrink; keyboard tests for login and checkout; manual [screen-reader checklist](a11y/screen-reader-checklist.md) | nightly                               |
| Visual        | Masked full-page snapshots on Desktop Chromium and Pixel 7; baselines regenerated only by `snapshots.yml` in the Playwright image                                                         | nightly                               |
| Resilience    | `page.route()` mocks: HTTP 500, timeout, slow network, offline on search and basket                                                                                                       | nightly                               |
| Load (k6)     | Search, login and basket flows; smoke, load (25 VUs), stress and spike profiles; thresholds in `perf/k6/thresholds.js`                                                                    | nightly (smoke and load)              |
| Page speed    | Lighthouse CI on three pages with LCP, CLS and TBT budgets                                                                                                                                | nightly                               |
| Security      | ZAP baseline with a logged-in context, ZAP API scan, header suite, manual [OWASP checklist](security/manual-owasp-checklist.md); CodeQL, gitleaks and `npm audit` on ShopGuard            | nightly; manual per release           |
| App upgrade   | A Renovate PR bumps `sut.json`; the PR gate runs against the candidate; `compare.yml` runs the same suite on the pinned and the candidate version and diffs every result                  | upgrade PRs (never auto-merged)       |

## 7. Pass and fail criteria

- **Test:** passes when every assertion holds. A test marked with `knownDefect()` passes when it fails for the
  recorded reason (expected failure).
- **Suite:** passes when no test outside `@quarantine` fails and its threshold file in `thresholds/` holds.
- **Release:** the exit criteria in the [strategy](test-strategy.md#entry-and-exit-criteria).

## 8. Suspension and resumption

| Suspend when                                                                              | Resume when                                                            |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Global setup fails: health check, version pin or admin sign-in                            | The environment is fixed or the pin deliberately updated               |
| More than 20% of a suite fails for one root cause                                         | The cause is fixed, or quarantined with an issue                       |
| The flaky rate exceeds 2% for a week                                                      | Root causes are fixed and recorded in [flaky-tests.md](flaky-tests.md) |
| A heavy tool is pointed at a host outside the allow-list (refused by `assertAllowedHost`) | A reviewed config change adds the host                                 |

## 9. Deliverables

| Deliverable                                    | Location                                                              |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| Requirements, risk matrix, strategy, this plan | `docs/`                                                               |
| API notes (endpoint inventory)                 | [docs/api-notes.md](api-notes.md)                                     |
| Automated suites                               | `targets/*/tests/`, `suites/generic/`, `perf/`, `security/`           |
| Bug reports                                    | [docs/bugs/](bugs/README.md), GitHub Issues                           |
| Traceability matrix (generated)                | [docs/rtm.md](rtm.md), `reports/rtm.json`                             |
| Per-run results                                | `reports/run-summary.json`, Allure report, Playwright HTML report     |
| Quality dashboard                              | GitHub Pages                                                          |
| Test summary report                            | [docs/reports/test-summary-report.md](reports/test-summary-report.md) |
| Performance report                             | [docs/reports/performance-report.md](reports/performance-report.md)   |
| Manual cases                                   | Qase project `SG` (when configured), linked by `QaseID`               |

## 10. Environment

- Node.js 24 (`.nvmrc`), npm workspaces, Playwright Test 1.65.2 with its bundled browsers.
- Docker for the apps, k6, ZAP and the CI runner image; each stack on its own network (`sg-net`) with the app reachable
  as `sut`; host ports bound to 127.0.0.1.
- Secrets: `.env` locally (git-ignored), GitHub Actions secrets in CI. None is required: without
  `SG_ADMIN_PASSWORD` CI uses the target's public demo admin password.

## 11. Schedule

About 150 hours over 14 weeks at 10 to 12 hours a week. Each phase ends at a gate; a phase that misses its gate moves
its Should and Could items to P8 rather than delaying the next phase.

| Phase | Weeks    | Focus                                                 | Gate                                                                                                                     |
| ----- | -------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| P0    | 1        | Discovery and planning                                | G0: every in-scope feature has a risk score; every risk-15+ feature has planned API and UI tests                         |
| P1    | 2 to 3   | Foundation and CI skeleton                            | G1: clone, `npm ci`, `npm run test:smoke` passes on a clean machine; PR gate under 5 min; 4 workers log 4 distinct users |
| P2    | 4 to 5   | API test layer                                        | G2: API suite under 90 s in CI; every response schema-checked; passes in random order                                    |
| P3    | 6 to 7   | UI journeys and devices                               | G3: all risk-15+ journeys automated; green on 3 desktop engines and 2 emulated phones; zero hard waits                   |
| P4    | 8        | Pipeline and reporting                                | G4: report URL refreshes on every main run; PR gate under 5 min; full functional run under 12 min                        |
| P5    | 9 to 10  | Non-functional testing                                | G5: every non-functional job has thresholds that fail the nightly run; every finding triaged                             |
| P6    | 11 to 12 | Platform expansion (PrestaShop, dashboard, RTM, Qase) | G6: PrestaShop generic suites green with zero core changes; dashboard shows 7+ nightly runs; RTM regenerates in CI       |
| P7    | 13 to 14 | Hardening and release                                 | G7: seven consecutive green nightly runs; an outside reviewer runs it from the README alone; v1.0.0 released             |

## 12. Roles and responsibilities

| Role                | Responsibility                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| QA engineer (owner) | Plans, writes and maintains tests and docs; triages failures and ZAP alerts; runs gate reviews |
| Reviewer            | Reviews every PR against the PR checklist; reviews visual baseline changes image by image      |
| Target-pack author  | Keeps a pack's manifest, auth strategy, page objects and known defects current                 |
| CODEOWNERS          | Approve changes to `packages/core`, workflows and thresholds once a second contributor joins   |

## 13. Risks and contingencies

Product risks drive test depth and are scored in the [risk matrix](risk-matrix.md). Project risks R1 to R9 and their
triggers are in the [project risk register](risk-matrix.md#project-risk-register).

## 14. Defect management

Defects move **New → Triaged → In progress → Fixed → Verified → Closed**. Planted Juice Shop flaws get the extra
state **Known (by design)**: they stay visible in reports and bug reports without blocking the pipeline.

| Severity    | Meaning                                           | Example                                |
| ----------- | ------------------------------------------------- | -------------------------------------- |
| S1 Critical | Data loss, security breach or checkout impossible | One customer can read another's orders |
| S2 Major    | Core journey broken with a workaround             | Basket quantity resets after login     |
| S3 Minor    | Non-core feature wrong                            | Review date shows the wrong format     |
| S4 Trivial  | Cosmetic                                          | Misaligned icon at one breakpoint      |

Priority is set separately by business impact: **P1** fix now, **P2** this release, **P3** backlog. Every bug report
has steps to reproduce and evidence (trace, HAR, screenshot or captured response); see [docs/bugs/](bugs/README.md).

## 15. Approval

The plan is approved at gate G0 by the project owner and revised at each gate review. Changes are made by PR.
