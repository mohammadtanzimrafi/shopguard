# Architecture decision records

Each ADR records one decision: the context that forced it, what was decided, what follows from it and what was
rejected. ADRs are immutable once accepted; a changed decision gets a new ADR that supersedes the old one.

| ADR                                             | Decision                                                                    | Status   | Phase |
| ----------------------------------------------- | --------------------------------------------------------------------------- | -------- | ----- |
| [ADR-001](ADR-001-playwright-typescript.md)     | Playwright Test with TypeScript for UI and API                              | Accepted | P1    |
| [ADR-002](ADR-002-npm-workspaces-monorepo.md)   | npm workspaces monorepo: core, targets, suites, tools, dashboard            | Accepted | P1    |
| [ADR-003](ADR-003-zod-contracts.md)             | Zod for config and API contracts                                            | Accepted | P1    |
| [ADR-004](ADR-004-worker-scoped-accounts.md)    | Worker-scoped users via API, one session per persona per worker             | Accepted | P1    |
| [ADR-005](ADR-005-pinned-app-version.md)        | App pinned by tag and digest; upgrades only through Renovate PRs            | Accepted | P1    |
| [ADR-006](ADR-006-allure3-and-run-summary.md)   | Allure 3 plus Playwright HTML; run-summary JSON feeds the dashboard         | Accepted | P4    |
| [ADR-007](ADR-007-k6-and-lighthouse-ci.md)      | k6 for API load; Lighthouse CI for frontend budgets                         | Accepted | P5    |
| [ADR-008](ADR-008-zap-in-docker.md)             | OWASP ZAP in Docker: baseline and API scan, nightly                         | Accepted | P5    |
| [ADR-009](ADR-009-target-pack-contract.md)      | TargetPack contract with capability flags; generic suites read the manifest | Accepted | P6    |
| [ADR-010](ADR-010-static-dashboard-on-pages.md) | Static dashboard on GitHub Pages; history kept on the gh-pages branch       | Accepted | P6    |

## Template

```markdown
# ADR-0NN Title in the imperative

- Status: Proposed | Accepted | Superseded by ADR-0MM
- Date: YYYY-MM-DD

## Context

What forces the decision: requirements, constraints, the problem seen.

## Decision

What we do, stated so it can be checked in the code.

## Consequences

What becomes easier, what becomes harder, what we must now maintain.

## Alternatives considered

Each option and why it lost.
```

Add a new ADR when a choice is expensive to reverse, affects more than one package, or a reviewer asks "why not X?".
