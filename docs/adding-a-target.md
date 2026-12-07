# Adding a target

A new shop becomes a **target pack**: one folder under `targets/<id>/` that implements the TargetPack contract. The
generic suites (smoke, links, headers, accessibility, visual) run against it as soon as its manifest lists pages;
deeper API tests and journeys are added inside the pack. Nothing in `packages/core` or `suites/` changes
([ADR-009](adr/ADR-009-target-pack-contract.md)).

Two packs to learn from:

- [`targets/juice-shop/`](../targets/juice-shop/) — a JSON API, token auth, full API and UI suites.
- [`targets/prestashop/`](../targets/prestashop/) — no customer API, so `auth.ts` registers and signs in through the
  theme's HTML forms over HTTP.

## 1. Scaffold the pack

```bash
npm run new:target -- --name acme-shop --display-name "Acme Shop" --base-url http://localhost:8080
npm install   # links @shopguard/target-acme-shop into the workspace
```

The scaffolder copies `packages/tools/templates/target/` to `targets/acme-shop/`, writes
`docker/compose.acme-shop.yml`, and refuses to overwrite an existing pack. The id must be lower-case letters, digits
and dashes; it becomes the package name `@shopguard/target-<id>`, which is how the registry finds the pack.

```text
targets/acme-shop/
├── package.json        @shopguard/target-acme-shop, main: target.ts
├── target.ts           the manifest (default export)
├── auth.ts             AuthStrategy
├── sut.json            the pinned app version
├── README.md
└── tests/api/health.spec.ts
```

## 2. Pin the app (`sut.json`)

```json
{
  "image": "acme/shop",
  "tag": "4.2.1",
  "digest": "sha256:<64 hex characters>",
  "healthPath": "/health"
}
```

- `version` is optional: it defaults to the tag without a leading `v` (`v4.2.1` and `4.2.1` both mean 4.2.1). Set it
  only when the tag does not name the version the app reports (for example `4.2.1-apache`); global setup compares it
  with `versionProbe`.
- `digest` is required and checked by the config schema (`sha256:` + 64 hex). Get it with
  `docker buildx imagetools inspect acme/shop:4.2.1`.
- `npm run env:up -- --target acme-shop` starts the stack with `SG_SUT_IMAGE=<image>:<tag>@<digest>`, so the version
  lives in this one file ([ADR-005](adr/ADR-005-pinned-app-version.md)). Renovate opens a PR when a new tag appears.
- `healthPath` must answer 200 once the app is ready; global setup waits up to 120 s for it.
- If the app reports its version, add `sut.versionProbe` in `target.ts` (Juice Shop reads
  `/rest/admin/application-version`). Global setup then stops the run when the running version differs from the pin.

## 3. Fill the manifest (`target.ts`)

The contract is [`packages/core/src/target/contract.ts`](../packages/core/src/target/contract.ts). The registry
validates every pack at load time and refuses one whose `contractVersion` major differs from the core's.

| Field             | Required | What to put there                                                                                                                                                          |
| ----------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `name`      | yes      | Same id as the folder; display name for reports                                                                                                                            |
| `contractVersion` | yes      | `TARGET_CONTRACT_VERSION` from `@shopguard/core`                                                                                                                           |
| `baseURL`         | yes      | URL of the local stack; `SG_BASE_URL` overrides it                                                                                                                         |
| `sut`             | yes      | `sut.json`, plus an optional `versionProbe(request)`                                                                                                                       |
| `roles`           | yes      | `guest`, `customer`, `admin` with a description; `admin.seeded.email` for a demo admin used read-only                                                                      |
| `auth`            | yes      | The AuthStrategy (step 4)                                                                                                                                                  |
| `pages`           | yes      | `PageSpec[]`: drives every generic suite (below)                                                                                                                           |
| `capabilities`    | yes      | Flags that switch suites on or off (below)                                                                                                                                 |
| `ui`              | no       | `cookies` every persona starts with (dismiss banners), `transientSelectors` (toasts masked in snapshots and excluded from axe), `consoleErrorAllowList`, `testIdAttribute` |
| `perf`            | no       | `lighthousePages` (page names) and the `search` endpoint the k6 search scenario calls                                                                                      |
| `security`        | no       | `zapContext` (file in `security/zap/contexts/`) and `apiDefinition` (OpenAPI for the ZAP API scan)                                                                         |
| `knownDefects`    | no       | Defects of the pinned version (step 6)                                                                                                                                     |

### Pages

```ts
pages: [
  { name: 'home', path: '/', ready: '.product-grid', suites: ['a11y', 'visual', 'perf'], masks: ['.carousel'] },
  { name: 'login', path: '/login', ready: '#login-form', suites: ['a11y', 'visual'] },
  { name: 'orders', path: '/account/orders', persona: 'customer', ready: '.order-list' },
],
```

- `name` is a stable id (`[a-z0-9-]`) used in test titles, snapshot names and reports.
- `ready` is a selector that proves the page rendered; suites wait for it before checking anything.
- `persona` opens the page signed in (default: guest).
- Every page takes part in smoke and links; `suites` adds `a11y`, `visual` and `perf`.
- `masks` hides dynamic content in visual snapshots.

### Capabilities

| Flag        | Meaning                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------ |
| `api`       | The app has a JSON API; when `false` the headers suite skips its API-response checks       |
| `checkout`  | Customers can place orders; checkout journeys call `requireCapability(target, 'checkout')` |
| `a11y`      | The generic accessibility suite runs; skipped when `false`                                 |
| `visual`    | The generic visual suite runs; skipped when `false`                                        |
| `perf`      | `perf` settings are filled in, so the k6 and Lighthouse runners have URLs to measure       |
| `zap`       | ZAP may scan the app; `npm run security:zap` refuses a target without it                   |
| `languages` | Languages the localisation tests cover, English first                                      |

Skips are explicit: a suite calls `requireCapability(target, 'visual')`, which calls `test.skip()` with the reason,
so the report shows what was not run.

## 4. Implement the AuthStrategy (`auth.ts`)

```ts
export const auth: AuthStrategy = {
  async createAccount(role, ctx) {
    const email = accountEmail(ctx.runId, ctx.workerIndex, ctx.sequence); // sg+<runId>-w<n>-<seq>@shopguard.test
    const password = strongPassword();
    // register through the app's API (or its registration form over HTTP)
    return { role, email, password };
  },
  async signIn(account, ctx) {
    // log in through the API; return what API clients and browsers need
    return { headers: { Authorization: `Bearer ${token}` }, storageState: { cookies: [...], origins: [...] } };
  },
};
```

- `createAccount` is called once per worker and persona (`customer`, `customerB`), lazily, so no two workers share an
  account ([ADR-004](adr/ADR-004-worker-scoped-accounts.md)). Use `accountEmail()` so every record traces to its run.
- `signIn` returns `headers` for API clients, `storageState` for browsers, an optional `initScript` for state storage
  state cannot hold (Juice Shop puts the basket id in `sessionStorage`), and optional `data` (basket id, user id).
- Prefer the API. If the app has none, submit the login form over HTTP (PrestaShop) and return the session cookie.
- The admin is never created: the seeded account signs in with `SG_ADMIN_PASSWORD` and is used read-only.

Guest-only suites (smoke, links, headers, a11y and visual on guest pages) run before `auth.ts` is implemented.

## 5. Start the stack and run the generic suites

```bash
npm run env:up -- --target acme-shop
SG_TARGET=acme-shop SG_ADMIN_PASSWORD=<demo admin password> npm run test:generic
```

Check `docker/compose.acme-shop.yml` first: the app is the service `sut` on network `sg-net`, ports bind to
`127.0.0.1`, and a database (if any) goes in the same file. k6 and ZAP join `sg-net` and reach the app as
`http://sut:<port>`, which the heavy-tool allow-list accepts.

## 6. Grow the pack

Add, inside `targets/acme-shop/` only:

- `api/` clients extending `ApiClient` and `schemas/` with Zod contracts; `tests/api/` specs.
- `pages/` and `components/` extending `BasePage` and `BaseComponent` (locators and actions, no assertions);
  `tests/e2e/` journeys and `tests/component/` checks.
- `known-defects.ts`: defects of the pinned version with a bug report in `docs/bugs/`, and `matches` keys such as
  `headers:content-security-policy` or `a11y:button-name` so generic suites recognise them.
- A fixtures file extending the core `test` with pack fixtures (Juice Shop adds `api`, `freshCustomer`, `seed`).
- Accessibility baselines appear in `suites/generic/a11y/baselines/<id>.json` and visual baselines under
  `suites/generic/visual/baselines/<id>/` after the first reviewed run.

ESLint enforces the boundaries: a pack imports only `@shopguard/core` (and its own files), never another pack,
`suites/` or other `packages/`.

## 7. Wire it into CI and the dashboard

- Add the id to the target matrix in the nightly workflow (and to `pr.yml`/`main.yml` if it should gate merges).
- Add a ZAP context `security/zap/contexts/<id>.yaml` if `zap` is on.
- The dashboard picks the target up from `history/<id>/` on the first published run.
- Document the pack in `targets/<id>/README.md`: how to run it, its personas and its known gaps.

## Checklist

- [ ] `sut.json` pinned by tag and digest; `healthPath` answers 200.
- [ ] `target.ts` loads (`SG_TARGET=<id> npx playwright test --list` shows the generic tests).
- [ ] Generic smoke is green.
- [ ] Customers are created per worker (the run log shows one account per worker and persona).
- [ ] Capabilities match what the pack supports; every skip shows its reason.
- [ ] Known defects have bug reports.
- [ ] `git diff packages/core suites` is empty.
