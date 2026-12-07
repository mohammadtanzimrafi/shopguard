# ADR-006 Report with Allure 3 and Playwright HTML; feed the dashboard from run-summary JSON

- Status: Accepted
- Date: 2026-12-07

## Context

Stakeholders need one public report per run with history and retries, engineers need Playwright's trace-aware HTML
report, and the dashboard needs numbers from every test type (functional, accessibility, visual, performance,
security), not only Playwright's. The original plan wired Allure without history (gap G5) and had no single view
(gap G14).

## Decision

- **Playwright HTML** (merged from shard blob reports by `playwright merge-reports --config
playwright.merge.config.ts`) for engineers: traces, screenshots, videos and sanitised HAR files.
- **Allure 3** (`allure` npm package, `allurerc.mjs`) for the published report. Its history is a plain JSONL file
  (`allure-history/<target>/history.jsonl`) kept on the gh-pages branch and restored before each generate.
- **A summary reporter** in core (`@shopguard/core/reporter`) writes `reports/functional.json` with every test's
  outcome, tags, stories, Qase ids and linked issues.
- **`npm run collect`** reads `functional.json` plus the a11y, k6, Lighthouse and ZAP JSON files and writes one
  `reports/run-summary.json`, validated by `RunSummarySchema`. Thresholds, the flaky report, notifications, the PR
  comment and the dashboard all read that file.

## Consequences

- No Java on runners (Allure 2 needed it).
- Every publisher reads one schema-checked file, so adding a test type means adding one mapping in the collector.
- Two HTML reports exist; the README explains which to open when.
- Evidence attached to the public report must be sanitised: `sanitizeHar()` masks auth headers, cookies and secret
  fields before a HAR is attached.

## Alternatives considered

- **Allure 2:** mature, but needs a JVM and stores history as a directory tree.
- **ReportPortal:** rich analytics, but needs a server and a database.
- **Playwright HTML only:** no history, no cross-run trends, nothing for non-Playwright results.
