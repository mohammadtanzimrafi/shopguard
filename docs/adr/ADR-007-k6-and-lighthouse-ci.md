# ADR-007 Use k6 for API load and Lighthouse CI for frontend budgets

- Status: Accepted
- Date: 2026-12-07

## Context

Performance needs two views: how the API behaves under concurrent users (US-37), and how fast key pages load for one
user (US-38). The original plan had one load profile, no trend and no frontend metrics (gap G10). Both checks must fail
CI on a threshold breach, write JSON for the collector, and never be pointed at a host ShopGuard does not run (R9).

## Decision

- **k6** for API load. Scenarios in `perf/k6/scenarios/` (generic, driven by the pack's `perf.search` settings) and
  `targets/<id>/perf/k6/` (pack flows such as login and basket). Profiles smoke, load (25 VUs), stress and spike in
  `perf/k6/lib/profiles.js`; thresholds in `perf/k6/thresholds.js` (p95 < 800 ms, errors < 1%), so a breach fails the
  k6 process. `--summary-export` writes `reports/k6/<scenario>-<profile>.json`.
- **Lighthouse CI** (`@lhci/cli`, pinned) for page budgets on the pack's `perf.lighthousePages`, configured in
  `perf/lighthouse/lighthouserc.json` (LCP ≤ 2.5 s, CLS ≤ 0.1, TBT budget).
- Both run through `npm run perf:k6` and `npm run perf:lighthouse`, which call `assertAllowedHost()` first.
- CI numbers are read as trends, not absolute truth (risk R6); one documented local reference run anchors them.

## Consequences

- Load tests are JavaScript files under version control, reviewed like code.
- Thresholds live in versioned files and fail the nightly run.
- k6 runs in Docker on `sg-net` in CI, so it reaches the app as `sut`, an allow-listed host.
- Lighthouse measures a single, cold page load; it does not replace field data.

## Alternatives considered

- **JMeter:** powerful, but XML test plans, a JVM and a GUI-first workflow.
- **Artillery:** YAML scenarios and good Node integration, but weaker threshold and summary-export support at the
  time of the decision.
- **Playwright timing alone:** measures one user; no load, no standard web-vitals budgets.
