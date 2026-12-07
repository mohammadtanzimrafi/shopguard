# Bug reports

Defects found in OWASP Juice Shop 20.2.0 during exploration and automation. Each report has copy-pasteable
reproduction steps and the response observed when it was filed.

## Read this first: most of these are by design

Juice Shop is a deliberately insecure training application. Many of the defects below are planted for security
training and will never be fixed upstream. ShopGuard still reports them, for two reasons:

- they are real defects by any shop's standard, so the suite must detect them, and
- a test that tracks one turns red the day the behaviour changes (fixed upstream, or broken differently), which is
  exactly the signal an upgrade needs.

Three are exceptions, ordinary bugs tracked the same way until fixed upstream: [JS-022](JS-022-reset-plus-email.md)
in the reset form, found because ShopGuard's test accounts use `+` addresses; [JS-027](JS-027-carousel-images-without-alt.md),
images without a text alternative; and [JS-028](JS-028-mobile-track-order-covered.md), a layout that hides the
order tracking button on phones, found by the mobile device projects.

Planted defects get the extra lifecycle state **Known (by design)** (see [test strategy](../test-strategy.md#known-defects)).
Every tracking test asserts the correct behaviour and calls `knownDefect(DEFECTS.<name>)`, which marks it as an expected failure
with a link back to the report. The registry of known defects is
[`targets/juice-shop/known-defects.ts`](../../targets/juice-shop/known-defects.ts); generic suites find theirs by the
`matches` keys (`headers:<name>`, `a11y:<rule>`).

Priority states the business impact if a production shop behaved this way. Severity follows the scale in the
[test plan](../test-plan.md#14-defect-management).

## Environment

| Item           | Value                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| App            | OWASP Juice Shop 20.2.0                                                                                 |
| CI image       | `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Evidence taken | 2026-12-07, official 20.2.0 release build on `http://localhost:3000` (bound to 127.0.0.1)               |
| Tools          | bash, curl, Node.js 24; axe-core via `@axe-core/playwright` for JS-013                                  |

## Reproducing

Every report starts from the same setup, which registers two throwaway customers (A and B) and exports their ids,
tokens and basket ids:

```bash
source docs/bugs/repro-env.sh
```

The script lives in [`repro-env.sh`](repro-env.sh). It refuses nothing by itself: run it only against a Juice Shop
you host (`SG_BASE_URL` defaults to `http://localhost:3000`). Ids in the evidence blocks are from the filing run and
will differ on yours. Stack-trace paths are redacted to `<install-dir>`.

## Index

| ID                                                 | Title                                                                                     | Sev | Pri | Story        | OWASP        | Tracked by                                                  |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------- | --- | --- | ------------ | ------------ | ----------------------------------------------------------- |
| [JS-001](JS-001-basket-idor-read.md)               | A customer can read another customer's basket                                             | S1  | P1  | US-26        | A01 · API1   | `tests/api/access-control.spec.ts`                          |
| [JS-002](JS-002-basket-item-idor-write.md)         | A customer can change another customer's basket item                                      | S1  | P1  | US-26        | A01 · API1   | `tests/api/access-control.spec.ts`                          |
| [JS-003](JS-003-user-list-exposed.md)              | Any customer can list every user account, admin included                                  | S2  | P1  | US-28, US-29 | A01 · API5   | `tests/api/access-control.spec.ts`                          |
| [JS-004](JS-004-user-profile-idor.md)              | A customer can read another customer's profile                                            | S2  | P2  | US-28        | A01 · API1   | `tests/api/access-control.spec.ts`                          |
| [JS-005](JS-005-quantity-not-validated.md)         | Basket item quantity accepts zero and negative values                                     | S2  | P2  | US-14        | A06 · API6   | `tests/api/basket.spec.ts`                                  |
| [JS-006](JS-006-duplicate-item-500.md)             | Adding a product already in the basket returns HTTP 500 with an HTML error page           | S3  | P2  | US-10, US-14 | A10          | `tests/api/basket.spec.ts`                                  |
| [JS-007](JS-007-password-change-get.md)            | Password change uses GET with passwords in the URL and returns the password hash          | S2  | P1  | US-04, US-30 | A04 · API3   | `tests/api/auth.spec.ts`, `tests/api/data-exposure.spec.ts` |
| [JS-008](JS-008-password-change-no-current.md)     | Password change succeeds without the current password                                     | S1  | P1  | US-04, US-30 | A07 · API2   | `tests/api/auth.spec.ts`                                    |
| [JS-009](JS-009-memories-leak-hashes.md)           | The photo wall API exposes password hashes and deluxe tokens                              | S1  | P1  | US-30        | A01 · API3   | `tests/api/data-exposure.spec.ts`                           |
| [JS-010](JS-010-registration-server-validation.md) | The API registers accounts with invalid e-mail addresses and 2-character passwords        | S2  | P2  | US-03        | A07 · API6   | `tests/api/registration.spec.ts`                            |
| [JS-011](JS-011-guest-review-forgery.md)           | Guests can post reviews under any author name                                             | S2  | P2  | US-09        | A01 · API1   | `tests/api/products.spec.ts`                                |
| [JS-012](JS-012-empty-basket-checkout.md)          | Checking out an empty basket creates an order                                             | S3  | P3  | US-20        | A06 · API6   | `tests/api/checkout.spec.ts`                                |
| [JS-013](JS-013-icon-buttons-without-names.md)     | Basket and address icon buttons have no accessible name                                   | S3  | P2  | US-34        | WCAG 4.1.2   | `suites/generic/a11y/` (`a11y:button-name`)                 |
| [JS-014](JS-014-missing-csp.md)                    | No Content-Security-Policy header                                                         | S3  | P2  | US-39        | A02          | `suites/generic/headers/`                                   |
| [JS-015](JS-015-wildcard-cors.md)                  | Every response allows any origin (Access-Control-Allow-Origin: \*)                        | S3  | P2  | US-39        | A02 · API8   | `suites/generic/headers/`                                   |
| [JS-016](JS-016-missing-referrer-policy.md)        | No Referrer-Policy header                                                                 | S4  | P3  | US-39        | A02          | `suites/generic/headers/`                                   |
| [JS-017](JS-017-product-tampering.md)              | Any customer can change product prices                                                    | S1  | P1  | US-29        | A01 · API5   | `tests/api/access-control.spec.ts`                          |
| [JS-018](JS-018-registration-role-assignment.md)   | Registration accepts a role, so anyone can sign up as admin                               | S1  | P1  | US-29        | A01 · API3   | `tests/api/registration.spec.ts`                            |
| [JS-019](JS-019-token-password-hash.md)            | The login token carries the user's password hash                                          | S2  | P1  | US-30        | A04 · API3   | `tests/api/data-exposure.spec.ts`                           |
| [JS-020](JS-020-wallet-overdraw-500.md)            | Paying more than the wallet balance returns HTTP 500 with an HTML error page              | S3  | P3  | US-18        | A10          | `tests/api/checkout.spec.ts`                                |
| [JS-021](JS-021-user-list-deluxe-tokens.md)        | User listings include the deluxe membership tokens of other users                         | S3  | P2  | US-30        | A01 · API3   | `tests/api/data-exposure.spec.ts`                           |
| [JS-022](JS-022-reset-plus-email.md)               | The forgot-password form cannot find accounts whose e-mail contains '+'                   | S3  | P2  | US-05        | (functional) | `tests/e2e/account.spec.ts`                                 |
| [JS-023](JS-023-address-takeover.md)               | A customer can change another customer's address and take it over                         | S1  | P1  | US-27        | A01 · API1   | `tests/api/access-control.spec.ts`                          |
| [JS-024](JS-024-authentication-details-exposed.md) | Any customer can read every account's login details                                       | S2  | P1  | US-29, US-24 | A01 · API5   | `tests/api/access-control.spec.ts`                          |
| [JS-025](JS-025-security-answer-takeover.md)       | A guest can set the security answer of any account that has none, then reset its password | S1  | P1  | US-05        | A07 · API2   | `tests/api/auth.spec.ts`                                    |
| [JS-026](JS-026-captcha-answer-exposed.md)         | The contact form CAPTCHA endpoint returns its own answer                                  | S3  | P3  | US-30        | A06 · API6   | `tests/api/data-exposure.spec.ts`                           |
| [JS-027](JS-027-carousel-images-without-alt.md)    | About-page carousel images have no text alternative                                       | S3  | P3  | US-34        | WCAG 1.1.1   | `suites/generic/a11y/` (`a11y:image-alt`)                   |
| [JS-028](JS-028-mobile-track-order-covered.md)     | On phones the order history covers the "Track Your Order" button                          | S2  | P2  | US-22        | —            | `tests/e2e/orders.spec.ts` (mobile projects)                |

Paths under `tests/` are relative to `targets/juice-shop/`. OWASP codes: Top 10:2025 (`Axx`) and API Security
Top 10:2023 (`APIx`).

## Filing a new one

1. Reproduce it twice on the pinned version, with your own throwaway accounts.
2. Copy any report here as a template; name it `<ID>-<slug>.md`.
3. Add the defect to `targets/juice-shop/known-defects.ts` with the same id and slug, and a `matches` key if a generic
   suite should recognise it.
4. Write the test that asserts the correct behaviour and calls `knownDefect()`.
5. Add a row to the index above. In CI, open a GitHub Issue from the bug report template and link it from the report.
