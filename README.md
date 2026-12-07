# ShopGuard

ShopGuard is a test platform for e-commerce web apps, built on Playwright Test and TypeScript. One core runs API,
end-to-end, cross-device, accessibility, visual, performance and security checks against any shop described by a
**target pack**: a manifest, page objects and API clients for that app.

Two packs ship with it:

- **juice-shop** — OWASP Juice Shop 20.2.0, pinned by image digest. The reference pack: full API clients, page
  objects, journeys for 40 user stories, and 22 reproduced defects tracked as known failures.
- **prestashop** — PrestaShop with its demo catalogue. Generic suites plus one checkout journey (pays by cheque).
  Written without a running shop: see [targets/prestashop/README.md](targets/prestashop/README.md) before relying on
  it.

Juice Shop is deliberately insecure. Many "failures" it shows are planted training flaws; ShopGuard reports them as
known defects so the pipeline stays green and turns red only on new regressions. See
[docs/bugs/README.md](docs/bugs/README.md).

## Architecture

```mermaid
flowchart LR
  subgraph core["packages/core"]
    cfg[Config loader<br/>defaults → manifest → profile → env]
    fx[Fixtures<br/>sessions, personas, cleanup]
    http[ApiClient + Zod contracts]
    ui[BasePage]
    rep[Summary reporter]
    safe[Host allow-list]
  end
  subgraph packs["targets/*"]
    js[juice-shop<br/>manifest, clients, pages, tests]
    ps[prestashop<br/>manifest, pages, checkout]
  end
  gen["suites/generic<br/>smoke, links, headers, a11y, visual"]
  tools["packages/tools<br/>env, k6, Lighthouse, ZAP,<br/>collect, thresholds, rtm, new-target"]
  dash["packages/dashboard<br/>static site"]
  sut[(App under test<br/>Docker, pinned digest)]

  packs --> core
  gen --> core
  gen -. target registry .-> packs
  core --> sut
  tools --> sut
  rep --> tools
  tools --> dash
```

Import boundaries are enforced by ESLint: the core knows no app, generic suites reach an app only through the target
registry, and no pack imports another. [ADR-002](docs/adr/ADR-002-npm-workspaces-monorepo.md) and
[ADR-009](docs/adr/ADR-009-target-pack-contract.md) explain why.

## Quick start

Requirements: Node.js 24 (`.nvmrc`), Git, and Docker for the pinned app and the heavy tools (k6, ZAP).

```bash
npm ci
npx playwright install --with-deps
cp .env.example .env
npm run env:up          # Juice Shop on http://localhost:3000 (bound to 127.0.0.1), image pinned in targets/juice-shop/sut.json
npm run test:smoke
npm run report:open
```

Without Docker, run Juice Shop 20.2.0 yourself on port 3000 and skip `env:up`. Global setup checks the running
version against the pin and stops on a mismatch; set `SG_CHECK_VERSION=false` to explore another version anyway.

`SG_ADMIN_PASSWORD=admin123` in `.env.example` is Juice Shop's publicly documented demo password. Test accounts are
created per worker on the reserved `shopguard.test` domain; no real e-mail address is ever used.

## Commands

| Group       | Command                   | What it does                                                                        |
| ----------- | ------------------------- | ----------------------------------------------------------------------------------- |
| Environment | `npm run env:up`          | Starts the target's Docker stack and waits for its health path (`-- --target <id>`) |
|             | `npm run env:down`        | Stops it                                                                            |
|             | `npm run env:reset`       | Removes the stack and its volumes, then starts it again                             |
| Functional  | `npm test`                | Every Playwright project                                                            |
|             | `npm run test:smoke`      | `@smoke` tests on the API and Chromium projects                                     |
|             | `npm run test:api`        | API project                                                                         |
|             | `npm run test:e2e`        | Chromium, Firefox and WebKit                                                        |
|             | `npm run test:devices`    | The three desktop engines plus Pixel 7 and iPhone 14                                |
|             | `npm run test:generic`    | `@generic` suites: smoke, links, headers, accessibility                             |
|             | `npm run test:a11y`       | axe-core scans of the declared pages                                                |
|             | `npm run test:visual`     | Screenshot comparison on Chromium and Pixel 7                                       |
|             | `npm run test:resilience` | Mocked API failures and slow networks                                               |
|             | `npm run test:quarantine` | Quarantined tests only (report-only)                                                |
| Performance | `npm run perf:k6`         | k6 scenario: `-- --scenario search --profile smoke\|load\|stress\|spike [--docker]` |
|             | `npm run perf:lighthouse` | Lighthouse CI on the pack's perf pages with the budgets in `perf/lighthouse/`       |
| Security    | `npm run security:zap`    | ZAP in Docker: `-- --mode baseline\|api`                                            |
| Results     | `npm run collect`         | Merges every source into `reports/run-summary.json`                                 |
|             | `npm run thresholds`      | Compares it with `thresholds/*.json`; writes `reports/breaches.json`                |
|             | `npm run compare`         | Diffs two functional reports (pinned vs candidate app); exits 1 on regressions      |
|             | `npm run flaky`           | Flaky tests and the flaky rate from `reports/functional.json`                       |
|             | `npm run rtm`             | Writes `docs/rtm.md` and `reports/rtm.json`; `-- --check` fails on uncovered risk   |
|             | `npm run notify`          | Posts a run summary to `SG_CHAT_WEBHOOK` (skips when unset)                         |
| Reports     | `npm run report:open`     | Opens the Playwright HTML report                                                    |
|             | `npm run report:allure`   | Generates the Allure 3 report from `allure-results/`                                |
|             | `npm run dashboard:build` | Builds the trend dashboard into `site/`                                             |
| Authoring   | `npm run new:target`      | Scaffolds a pack: `-- --name <id> --display-name "<Name>" --base-url <url>`         |
| Quality     | `npm run lint`            | ESLint, including architecture boundaries and test-quality rules                    |
|             | `npm run format`          | Prettier, write                                                                     |
|             | `npm run format:check`    | Prettier, check                                                                     |
|             | `npm run typecheck`       | `tsc` over the whole repository                                                     |
|             | `npm run test:unit`       | `node:test` unit tests of the core, tools and dashboard                             |

Visual tests skip outside Linux because font rendering differs between systems; set `SG_VISUAL_ANY_OS=1` to compare
anyway. Baselines are regenerated by the **Update visual baselines** workflow. Accessibility baselines are updated with
`SG_A11Y_UPDATE_BASELINE=1 npm run test:a11y`; review the diff like code.

## Repository layout

```text
packages/
  core/          config, fixtures, ApiClient, BasePage, contracts, reporter, safety checks
  tools/         CLI tools behind the npm scripts; templates/ for new packs
  dashboard/     static trend dashboard published to GitHub Pages
targets/
  juice-shop/    manifest, sut.json, auth, api/ clients, schemas/, pages/, components/, tests/, perf/k6/
  prestashop/    manifest, sut.json, auth, pages/, components/, tests/e2e/checkout.spec.ts
suites/generic/  smoke, links, headers, a11y, visual: run against any pack
perf/            shared k6 scenarios and the Lighthouse CI budget file
security/zap/    ZAP automation contexts, OpenAPI document, reviewed rule decisions (rules.tsv)
thresholds/      quality gates per area (functional, a11y, visual, performance, security)
docker/          compose files per target, pinned tool images, CI runner image
docs/            requirements, strategy, plan, ADRs, bug reports, labs
.github/         workflows, setup action, issue and PR templates
```

## Configuration and profiles

Settings resolve in layers: core defaults → target manifest → profile → `SG_*` environment variables → command-line
overrides. The loader validates the result with Zod and stops on an invalid value, such as an unknown profile or target.

| Profile   | Workers | Retries | Test timeout | Evidence                               | Reporters                           |
| --------- | ------- | ------- | ------------ | -------------------------------------- | ----------------------------------- |
| `local`   | 50%     | 0       | 30 s         | Trace on failure                       | list, html, summary                 |
| `ci`      | 4       | 1       | 45 s         | Trace and video on failure, masked HAR | blob, github, allure, summary, qase |
| `nightly` | 4       | 2       | 60 s         | Trace and video on failure, masked HAR | blob, github, allure, summary, qase |

`SG_PROFILE` picks the profile (`ci` by default when `CI` is set). Other settings: `SG_TARGET`, `SG_BASE_URL`,
`SG_WORKERS`, `SG_RETRIES`, `SG_DEVICES`, `SG_CHECK_VERSION`, `SG_HEAVY_TOOL_HOSTS`; see `.env.example`. The Qase
reporter and chat alerts switch off when their secrets are empty.

## Reports

| Output                                | Written by                    | Content                                                         |
| ------------------------------------- | ----------------------------- | --------------------------------------------------------------- |
| `playwright-report/`, `test-results/` | Playwright                    | HTML report, traces, screenshots, videos                        |
| `reports/functional.json`             | Summary reporter              | One record per test: outcome, retries, tags, stories, defects   |
| `reports/a11y/`                       | Accessibility suite           | axe findings per page                                           |
| `reports/k6/`, `reports/lighthouse/`  | `perf:k6`, `perf:lighthouse`  | k6 summaries, Lighthouse results                                |
| `reports/zap/`                        | `security:zap`                | ZAP reports                                                     |
| `reports/run-summary.json`            | `collect`                     | One validated document for the whole run                        |
| `reports/breaches.json`               | `thresholds`                  | Threshold breaches, used by the issue and chat steps            |
| `allure-results/` → `allure-report/`  | Allure reporter (CI profiles) | Allure 3 report with history                                    |
| `site/`                               | `dashboard:build`             | Trend dashboard, published to `gh-pages` with the Allure report |

Templates for the human-written test summary and performance reports are in [docs/reports/](docs/reports/).

## Continuous integration

| Workflow                | Trigger                     | What runs                                                                                                            |
| ----------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| PR                      | Pull request                | Lint, format, types, unit tests, `rtm --check`, gitleaks; then API, `@smoke` and generic smoke                       |
| Main                    | Push to `main`, manual      | Functional suite on 3 engines × 3 shards, merged report, thresholds, flaky report, publish                           |
| Nightly                 | 21:00 UTC, manual           | All browser, device, links, a11y and resilience projects; visual; k6 load; Lighthouse; ZAP; quarantine (report-only) |
| Publish                 | Called by Main and Nightly  | Allure report with history and the dashboard to `gh-pages`                                                           |
| Release                 | `v*` tag on a green `main`  | GitHub release with notes from this repository's CHANGELOG                                                           |
| Update visual baselines | Manual                      | Regenerates baselines in the Playwright image and opens a PR                                                         |
| Compare app versions    | App-upgrade PR, manual      | Same suite on the pinned and the candidate app version; `npm run compare` diffs every result                         |
| CodeQL                  | Push, PR, Mondays 04:30 UTC | Static analysis of the TypeScript                                                                                    |

Renovate proposes app upgrades by editing `sut.json` (label `app-upgrade`, never auto-merged): the PR gate then runs
against the candidate version, and `compare.yml` runs the suite on both versions and lists every changed result. See [ADR-005](docs/adr/ADR-005-pinned-app-version.md).

## Adding a target

```bash
npm run new:target -- --name my-shop --display-name "My Shop" --base-url http://localhost:8080
```

Then pin the app in `targets/my-shop/sut.json`, describe pages and capabilities in `target.ts`, and run
`SG_TARGET=my-shop npm run test:generic`. The full walk-through is [docs/adding-a-target.md](docs/adding-a-target.md).

## Documentation

| Topic                                   | Document                                                                                                          |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| User stories, acceptance criteria, risk | [requirements.md](docs/requirements.md), [risk-matrix.md](docs/risk-matrix.md)                                    |
| How and why we test                     | [test-strategy.md](docs/test-strategy.md), [test-plan.md](docs/test-plan.md)                                      |
| Traceability                            | [rtm.md](docs/rtm.md) (generated)                                                                                 |
| Juice Shop API as observed              | [api-notes.md](docs/api-notes.md)                                                                                 |
| Defects with live reproductions         | [bugs/](docs/bugs/README.md)                                                                                      |
| Flaky-test policy and root-cause log    | [flaky-tests.md](docs/flaky-tests.md)                                                                             |
| Manual checks                           | [OWASP checklist](docs/security/manual-owasp-checklist.md), [screen reader](docs/a11y/screen-reader-checklist.md) |
| Architecture decisions                  | [adr/](docs/adr/README.md)                                                                                        |
| Hands-on exercises                      | [labs/](docs/labs/README.md)                                                                                      |
| Contributing, security policy, changes  | [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [CHANGELOG.md](CHANGELOG.md)                      |

## Safe use

Run ShopGuard only against apps you own or are allowed to test. Load tests, Lighthouse and ZAP refuse any host outside
`SG_HEAVY_TOOL_HOSTS` (default `localhost`, `127.0.0.1`, `sut`). Never point them at a public site. See
[SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE).
