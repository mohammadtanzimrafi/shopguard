# OWASP Juice Shop target pack

The primary target: [OWASP Juice Shop](https://github.com/juice-shop/juice-shop) v20.2.0 (Node.js, Angular, SQLite),
pinned by image digest in `sut.json`. Juice Shop is deliberately insecure, so many tests document real defects: each
one is recorded in `known-defects.ts`, written up in `docs/bugs/JS-xxx-*.md` and marked in the test with
`knownDefect()`, which turns it into an expected failure. When a defect is fixed the test starts passing and
Playwright reports it as "unexpectedly passed", the cue to close the bug and remove the marker.

## What is covered

| Folder             | Tests | Project             | What it proves                                                                                                                                                      |
| ------------------ | ----: | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/api`        |    70 | `api`               | Contracts (Zod schemas) and rules: registration, login, catalogue, reviews, basket limits, checkout totals, wallet, access control between customers, data exposure |
| `tests/e2e`        |    34 | each device project | User journeys in a browser: account, catalogue, basket, the checkout decision table, orders, access, privacy, languages                                             |
| `tests/component`  |    10 | each device project | One UI piece against mocked API answers: product grid counts and paging, basket badge, form validation                                                              |
| `tests/resilience` |     5 | `resilience`        | The shop stays usable when the product, login or basket API fails, drops the connection or answers slowly (US-40)                                                   |
| `tests/a11y`       |     4 | `a11y`              | Login and checkout with the keyboard alone (US-35); icon buttons with data present have accessible names (JS-013)                                                   |

The generic suites (`suites/generic`: smoke, links, headers, axe scans, visual snapshots) run against the 12 pages
declared in `target.ts`; k6, Lighthouse and ZAP read the same manifest (`perf`, `security`).

## Layout

| Path                    | Contents                                                                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `target.ts`             | The manifest: base URL, pin, roles, pages for the generic suites, capabilities, perf and ZAP settings                                                             |
| `auth.ts`               | Creates customers through `POST /api/Users`, signs in through `POST /rest/user/login`, builds the storage state                                                   |
| `api/`                  | Typed clients per area (`auth`, `users`, `products`, `basket`, `addresses`, `cards`, `delivery`, `orders`, `photoWall`, `admin`, `contact`) behind `JuiceShopApi` |
| `schemas/`              | Zod contracts for every response the tests read                                                                                                                   |
| `pages/`, `components/` | Page objects and components, gathered by the `JuiceShop` facade. Locators and actions only, no assertions                                                         |
| `fixtures.ts`           | `api(persona)`, `freshCustomer()`, `shopAs(persona or customer)` and `seed` (address, card, basket item, product, order)                                          |
| `mocks.ts`              | Route helpers for component and resilience tests: product, basket and login stand-ins and injected failures                                                       |
| `data/factories.ts`     | Registration, address and card factories; product and delivery ids                                                                                                |
| `known-defects.ts`      | JS-001 … JS-026 with severity and the generic-suite keys they explain                                                                                             |
| `perf/k6/`              | Pack-specific k6 scenarios (login, basket) on top of the generic search and page scenarios                                                                        |

## Test data rules

- **Personas.** `guest`, a per-worker `customer` created through the API, and the seeded `admin`, used read-only.
- **Fresh customers.** Tests that change an account (password, wallet, orders, basket in the UI) call
  `freshCustomer()`, so the shared worker customer stays predictable across tests.
- **Cleanup.** Records made through `seed` are removed after the test. Checkout consumes basket items, so items
  added for a checkout get no cleanup entry.
- **Stock.** Checkouts use `seed.product()`, the in-stock product with no per-customer limit and the most stock, so
  repeated runs never sell a product out. Tests that need a specific product use those in `PRODUCTS`.
- **Cards.** Juice Shop only accepts expiry years 2080–2099; `cardFactory` respects that.

## Run it

```bash
npm run env:up                                         # docker/compose.juice-shop.yml on http://localhost:3000
npm run test:api                                       # the API suite
npx playwright test targets/juice-shop --project=chromium
npm run test:resilience
npx playwright test targets/juice-shop/tests/a11y --project=a11y
npm run test:smoke                                     # @smoke across API and chromium, the pull-request gate
```

`SG_TARGET` defaults to `juice-shop`. Point `SG_BASE_URL` at another instance if the shop does not run on port 3000;
the host allow-list refuses anything that is not local or listed in the config.

## Quirks the pack handles

- The SPA routes with a hash (`/#/search`), keeps the token in a cookie and local storage and the basket id in
  session storage. `auth.ts` puts the first two in the storage state and the basket id in an init script, because
  storage state cannot carry session storage.
- Reviews written through the API store the product id as a string; seeded ones as a number. The schema coerces.
- Paying an order credits a bonus to the wallet; wallet tests include `order.bonus` in the expected balance.
- The forgot-password form does not URL-encode the e-mail address, so addresses with `+` cannot be found (JS-022);
  the reset journey uses a plain address and a separate test tracks the defect.
- Registering through `POST /api/Users` alone gives an account without a security answer, which anyone can then
  set (JS-025). `UsersClient.register`, which `auth.ts` uses for every customer, always adds one; the JS-025 test
  creates its account with `users.create` on purpose.
- Hacking-challenge toasts and their confetti are training-app noise and are hidden through `ui.transientSelectors`;
  the basket heading shows the per-run test e-mail, so visual snapshots mask it.
