# ADR-008 Run OWASP ZAP in Docker: baseline and API scans, nightly

- Status: Accepted
- Date: 2026-12-07

## Context

The original plan ran one unauthenticated passive scan and did not check the framework's own dependencies or secrets
(gap G11). Most of a shop's attack surface is behind login. Active scanning is aggressive and must never reach a
system ShopGuard does not host.

## Decision

- Use the official ZAP Docker image, pinned in `docker/images.json`, joined to the app's network `sg-net`.
- **Baseline scan** with a logged-in context: an Automation Framework plan per target
  (`security/zap/contexts/<id>.yaml`) spiders and passively scans with the `Authorization` header of a throwaway
  customer signed in through the pack's `AuthStrategy` (passed as `SG_ZAP_AUTH`).
- **API scan** (`zap-api-scan.py`) against the pack's OpenAPI definition (`security.apiDefinition`).
- Alert triage lives in `security/zap/rules.tsv` (rule id, action, reason). High alerts fail the nightly run; every
  high or medium alert whose rule is not in `rules.tsv` counts as untriaged and also fails it.
- `npm run security:zap -- --mode baseline|api` refuses targets without the `zap` capability and hosts outside
  `heavyToolHosts`.
- The framework itself is covered separately: CodeQL, gitleaks (pre-commit and CI), `npm audit --audit-level=high`
  nightly and Renovate.

## Consequences

- Logged-in pages and the API are scanned, not only the landing page.
- Juice Shop's planted flaws produce known alerts; triaging them once in `rules.tsv` keeps the run green and visible
  (risk R5).
- Scans add minutes to the nightly run only, never to the PR gate.

## Alternatives considered

- **Commercial DAST (Burp Suite Enterprise, Invicti):** deeper scanning, but licence cost and hosted infrastructure.
- **Unauthenticated baseline only:** misses most of the shop.
- **Active scan on every PR:** slow and noisy for a deliberately vulnerable app.
