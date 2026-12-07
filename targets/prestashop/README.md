# PrestaShop target pack

The second target: PrestaShop (PHP and MySQL) from the official image, installed automatically with the classic theme
and its demo catalogue. It proves that a new app gets ShopGuard's generic suites from its manifest alone, with no
change to `packages/core`, plus one checkout journey of its own.

> **UNVERIFIED: written without a running PrestaShop.** The pack type-checks, lints and loads through the registry
> (`SG_TARGET=prestashop npx playwright test --list`), but no test has run against a live shop yet. The selectors
> and form fields come from the classic theme's templates. Check the assumptions below on the first run and fix
> what differs.

## What is covered

| Area             | Source                                  | Notes                                                                                                           |
| ---------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Page health      | `suites/generic/smoke`, `links`         | 9 declared pages (home, search, product, login, registration, cart, contact, my-account, order-history)         |
| Security headers | `suites/generic/headers`                | Document rules only: the pack declares no API (`capabilities.api: false`)                                       |
| Accessibility    | `suites/generic/a11y`                   | 8 pages; the baseline must be created on the first run (see below)                                              |
| Visual           | `suites/generic/visual`                 | home (carousel masked), product, login, registration                                                            |
| Performance      | `perf/` runners                         | Lighthouse: home, product, login; k6 search on `/search?s=<term>`                                               |
| Security scan    | `security/zap/contexts/prestashop.yaml` | ZAP baseline with a signed-in customer                                                                          |
| Checkout journey | `tests/e2e/checkout.spec.ts`            | Register → add the demo t-shirt → address → default carrier → pay by check → confirmation (US-01, US-10, US-20) |

Page objects: `components/header.ts` (account link, cart count) and `pages/` (`RegistrationPage`, `ProductPage`,
`CartPage`, `CheckoutPage`, `OrderConfirmationPage`). They hold locators and actions only; assertions stay in tests.
Sign-in does not need a page object: `auth.ts` posts the login form directly.

## How it signs in

PrestaShop has no customer API (the webservice is off by default), so `auth.ts` drives the theme's HTML forms over
HTTP: it loads `/registration` or `/login`, keeps that form's hidden fields, posts the values without following
redirects (a redirect means success) and hands the session cookie to the browser as storage state. Each sign-in uses
its own request context because the session lives in a cookie. The seeded back-office employee signs in through the
back-office login page in a headless browser, the contract's UI fallback.

## Run it

```bash
npm run env:up -- --target prestashop          # docker/compose.prestashop.yml, waits for the shop
SG_TARGET=prestashop npm run test:generic       # smoke, links, headers, accessibility
SG_TARGET=prestashop npx playwright test targets/prestashop --project=chromium
```

In PowerShell set the target with `$env:SG_TARGET = 'prestashop'` before the npm commands.

First run only: record the accessibility baseline, review it, then commit
`suites/generic/a11y/baselines/prestashop.json`.

```bash
SG_TARGET=prestashop SG_A11Y_UPDATE_BASELINE=1 npm run test:a11y
```

The installer takes a few minutes on a cold start; the global setup waits up to two minutes for `/` to answer.
If PrestaShop is too slow for pull requests, run its suites nightly only (plan risk R4).

## Pin

`sut.json` pins `prestashop/prestashop:9.2.1` by its multi-platform index digest, read from Docker Hub's registry
API (`Docker-Content-Digest` of `manifests/9.2.1`). Tags `9.2.1`, `9.2`, `9` and `latest` shared that digest when it
was pinned. The front office does not report its version, so there is no `versionProbe`; the digest is the pin check.
Renovate proposes upgrades.

## Assumptions to check on the first run

- The stack matches `docker/compose.prestashop.yml`: `PS_INSTALL_AUTO=1`, `PS_DOMAIN=localhost:8080` (the shop
  redirects to its configured domain, so `SG_BASE_URL` must use the same host and port), `PS_FOLDER_ADMIN=admin-sg`,
  `ADMIN_MAIL=admin@shopguard.test`, `ADMIN_PASSWD` from `SG_ADMIN_PASSWORD`, `PS_LANGUAGE=en`, `PS_COUNTRY=GB`.
- Friendly URLs are on (installer default): `/login`, `/registration`, `/search`, `/cart`, `/order`, `/contact-us`,
  `/my-account`, `/order-history`. The product page uses `index.php?controller=product&id_product=1`, which works
  either way.
- Classic theme markup: `#login-form`, `#customer-form`, `.featured-products .product-miniature`,
  `button[data-button-action="add-to-cart"]`, `#blockcart-modal`, `.cart-grid`, `#checkout-addresses-step`,
  `button[name="confirm-addresses"]`, `button[name="confirmDeliveryOption"]`, `#payment-confirmation`,
  `#content-hook_order_confirmation`, `#order-details`.
- Registration needs the consent boxes of `ps_dataprivacy` (`customer_privacy`) and `psgdpr` (`psgdpr`); the HTTP
  registration sends both, the UI checks every required checkbox. The password policy accepts `strongPassword()`.
- The demo catalogue has product 1, "Hummingbird printed t-shirt", in stock, and products matching "mug".
- `ps_checkpayment` ("Pay by Check") is enabled and the default carrier needs no extra input.
- UK postcode `SW11 1AA` passes the country's postcode format; the phone number is optional or accepted.
- The back-office login page has an e-mail field and a password field and leaves the login URL on success.

## Known defects

None recorded. Findings from the first live run (for example missing security headers, which the generic header
suite will report) are triaged into `docs/bugs/PS-xxx-*.md` and listed in `target.ts` with `matches` keys such as
`headers:content-security-policy`, so they become expected failures instead of noise.
