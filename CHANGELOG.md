# Changelog

All notable changes to ShopGuard are recorded here. The format follows
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). The release workflow copies the section of a tagged
version into its GitHub release, so keep each heading in the form `## [x.y.z] - YYYY-MM-DD`.

## [Unreleased]

### Added

- Core: `waitForHealthy()`, `joinUrl()` and `UnhealthyError`, shared by the global setup and the `env` tool.
- Juice Shop: an API test that the shop offers every language the pack declares (US-31); the language journey now
  runs once per declared language.
- Performance report filled from a local reference run (k6 search, login and basket; Lighthouse home, login, about).
- Juice Shop known defects JS-027 (About-page carousel images without alt text) and JS-028 (on phones the order
  history covers the tracking button), both found by the first full run on all device projects.

### Changed

- CI no longer needs an `SG_ADMIN_PASSWORD` secret: without one it uses the target's public demo admin password.
- One accessibility report schema in the core, written by the generic suite and read by `collect-results`.
- `freshCustomer()` and the ZAP scan sign in through the same `createRoleSession()` as the personas.
- Evidence: request bodies are masked as form data only when they are form data, and temporary HAR files are always
  removed.
- Checkout tests read delivery prices with `DeliveryClient.price()`, which fails on an unknown method instead of
  letting a missing price through.
- The broken-links check waits for late content and fails when a page has no same-origin link to check.
- The dashboard keeps one copy of a run that appears twice in the history.
- `notify` validates the webhook URL and the breach file before sending.
- The browser-level security header check (US-39) moved from the Juice Shop privacy suite to the generic smoke
  suite, where it reuses the shared header rules and runs for every pack.

### Fixed

- Visual snapshots hide transient overlays instead of masking them, so a challenge toast or its confetti cannot
  shift the layout; the basket heading masks the per-run test e-mail.
- The Juice Shop header page object works on phone-sized screens, where the account entries live in the side
  navigation; the account and language journeys now pass on Pixel 7 and iPhone 14.
- Registration through the form waits until the shop has stored the account, so a slow shop no longer fails the
  journey.
- The run summary judges search performance from the load profile (else smoke); a local stress or spike run no
  longer decides the quality gate.

### Removed

- The unused `chatWebhook` setting, the unused `factories` field of the target pack contract, and exports nothing
  used.
- Unused page-object members in both packs.

## [1.0.0] - 2026-12-07

First release.

### Added

- `@shopguard/core`: layered configuration (defaults, manifest, profile, `SG_*` environment, CLI) validated with
  Zod; `local`, `ci` and `nightly` profiles; Playwright projects for API, three desktop engines, Pixel 7, iPhone 14,
  links, accessibility, visual, resilience and quarantine.
- Target pack contract 1.0.0 (`defineTarget`, `TARGET_CONTRACT_VERSION`) with roles, pages, capabilities, auth
  strategy, pinned `sut.json` and known defects; the target registry selects a pack with `SG_TARGET`.
- Fixtures for personas (`guest`, `customer`, `customerB`, `admin`) with worker-scoped accounts on the
  `shopguard.test` domain, a shared admin session, a cleanup registry and masked HAR evidence.
- `ApiClient` with status and Zod contract checks on every call, `expectApiError`, `expectSchema`, and `BasePage`.
- `meta()` for story and Qase traceability, `knownDefect()` for expected failures linked to bug reports, and
  `requireCapability()`.
- Summary reporter writing `reports/functional.json`.
- Host allow-list that refuses to aim k6, Lighthouse or ZAP at hosts outside `SG_HEAVY_TOOL_HOSTS`.
- Generic suites (`@generic`): page smoke, broken links, security headers, axe-core accessibility with baselines, and
  visual comparison, all driven by the pack manifest.
- Juice Shop 20.2.0 pack: typed clients and contracts, page objects, API, end-to-end, component, accessibility and
  resilience tests for user stories US-01 to US-40, k6 login and basket flows, and 26 known defects (JS-001 to
  JS-026) with live reproductions.
- PrestaShop pack: manifest for the generic suites and a checkout journey paid by cheque (US-01, US-10, US-20).
  Not yet run against a live shop.
- Tools: `env` (Docker stacks pinned by digest), `run-k6`, `run-lighthouse`, `run-zap`, `collect-results`,
  `check-thresholds`, `compare-runs`, `flaky-report`, `rtm` with a `--check` gate, `notify`, and the `new-target`
  scaffolder.
- Static dashboard with run history, published to GitHub Pages next to the Allure 3 report.
- GitHub Actions: PR gate, sharded main pipeline with quality gate, nightly full run, publish, release, visual
  baseline update, app-version comparison and CodeQL; Renovate for app and dependency upgrades.
- Documentation: requirements with risk scores, risk matrix, test strategy, test plan, API notes, 10 ADRs, bug
  reports, flaky-test log, manual OWASP and screen-reader checklists, report templates, and five labs.
