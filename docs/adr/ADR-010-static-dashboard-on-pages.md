# ADR-010 Publish a static dashboard on GitHub Pages and keep history on the gh-pages branch

- Status: Accepted
- Date: 2026-12-07

## Context

Quality must be visible in one place across test types and targets (gap G14, goal GL4), with trends over runs, at no
hosting cost and with one public link for reviewers.

## Decision

- `packages/dashboard` is a static site (HTML, CSS, vanilla JavaScript) built by `npm run dashboard:build`. The build
  copies the site and writes `data/index.json`, an index of every run per target.
- The gh-pages branch is both the store and the site: `history/<target>/<runId>.json` (one `run-summary.json` per
  run), `allure/<target>/` (the latest Allure 3 report), `allure-history/<target>/history.jsonl` and the dashboard at
  the root.
- `publish.yml`, called by the main and nightly workflows, appends the new summary, regenerates Allure with its
  history and the dashboard, and pushes to gh-pages. Runs publish one at a time (workflow concurrency), so pushes never
  race.
- Cards: pass-rate trend, flaky rate, new accessibility violations, visual diffs, search p95 and error rate, LCP per
  page, ZAP alerts by risk, the slowest ten tests and suite duration and retries (the framework's own health).

## Consequences

- No server, database or hosting bill; history is versioned in git and survives runner loss.
- The branch grows by one small JSON file per run; old runs can be pruned without losing the trend (the index is
  rebuilt from the files present).
- Everything published is public: summaries must hold no secrets, and attached evidence is sanitised
  ([ADR-006](ADR-006-allure3-and-run-summary.md)).

## Alternatives considered

- **Grafana with a time-series database:** better querying, but a server to host and secure.
- **Allure alone:** functional results only, one target per report.
- **GitHub Actions job summaries:** per run only, no trend.
