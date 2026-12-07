# ADR-001 Use Playwright Test with TypeScript for UI and API tests

- Status: Accepted
- Date: 2026-12-07

## Context

ShopGuard tests web shops end to end: REST APIs, browser journeys on three engines and two emulated phones,
accessibility and visual layout. Tests must run in parallel with isolated state, produce evidence on failure (trace,
video, HAR) and run identically on a laptop and in CI. The team is one QA engineer, so one runner and one language
for everything keeps the cost of context switches low.

## Decision

Use `@playwright/test` (pinned to an exact version, currently 1.65.2) with TypeScript in strict mode for every
browser and API test. API tests use Playwright's `APIRequestContext`; non-functional runners that Playwright does not
cover (k6, Lighthouse CI, ZAP) are wrapped by TypeScript scripts in `packages/tools`.

## Consequences

- One test runner, one fixture system, one report format for UI and API tests; API arrange steps share fixtures with
  UI tests.
- Worker-level parallelism and `fullyParallel` are built in, which makes data isolation a hard requirement
  ([ADR-004](ADR-004-worker-scoped-accounts.md)).
- Traces, videos, HAR recording, device emulation and `page.route()` mocking come with the runner.
- Browsers are tied to the Playwright version, so the version pin also pins Chromium, Firefox and WebKit, and the CI
  runner image (`mcr.microsoft.com/playwright:v1.65.2-noble`) must move with it.
- Playwright's TypeScript loader is used directly; there is no build step, and workspace packages point `main` at
  their `.ts` sources.

## Alternatives considered

- **Cypress:** strong debugging, but no WebKit on all platforms, one tab per test, and API testing through
  `cy.request` inside the browser model; parallelism needs the paid dashboard or third-party plugins.
- **Selenium or WebdriverIO:** broad browser support, but no built-in trace viewer, auto-waiting or API client;
  more glue code for the same result.
- **A separate API tool (Postman/Newman, REST Assured):** a second language or runner, and no shared fixtures with
  the UI tests.
