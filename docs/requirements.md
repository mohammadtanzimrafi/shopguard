# Requirements

User stories for the shops ShopGuard tests, written from exploratory sessions on OWASP Juice Shop 20.2.0 (account,
catalogue and search, basket and checkout, admin and access control). The stories describe what any web shop must
do, so the same IDs apply to every target pack; a pack that cannot support a story says so through its capabilities.

Every test carries at least one story ID through `meta({ story })`. `npm run rtm` joins those annotations with the
table below to build the [traceability matrix](rtm.md).

## Risk scoring

- **Likelihood (L)**, 1 to 5: how likely the feature is to break or be attacked, judged from its complexity, how often
  it changes and what exploration found.
- **Impact (I)**, 1 to 5: harm to customers or the business if it fails. 5 = money, data or account loss; 1 = cosmetic.
- **Risk = L × I.** Features scoring **15 or more** must be automated at both API and UI level (goal GL1). The
  [risk matrix](risk-matrix.md) shows the spread and the mitigation for each high risk.

## Stories

The table format is parsed by `packages/tools/src/rtm.ts`: keep one story per row and the column order unchanged.

| ID    | Story                                                                                    | Area           | L   | I   | Risk |
| ----- | ---------------------------------------------------------------------------------------- | -------------- | --- | --- | ---- |
| US-01 | Register an account                                                                      | Account        | 3   | 5   | 15   |
| US-02 | Log in, see my account, log out                                                          | Account        | 4   | 5   | 20   |
| US-03 | Registration enforces e-mail and password rules                                          | Account        | 3   | 3   | 9    |
| US-04 | Change my password                                                                       | Account        | 3   | 5   | 15   |
| US-05 | Reset my password with my security answer                                                | Account        | 3   | 5   | 15   |
| US-06 | Search products                                                                          | Catalogue      | 3   | 4   | 12   |
| US-07 | View product details                                                                     | Catalogue      | 2   | 3   | 6    |
| US-08 | Read product reviews                                                                     | Catalogue      | 2   | 2   | 4    |
| US-09 | Write a product review                                                                   | Catalogue      | 3   | 3   | 9    |
| US-10 | Add a product to the basket and see the count                                            | Basket         | 4   | 4   | 16   |
| US-11 | Change an item's quantity                                                                | Basket         | 4   | 4   | 16   |
| US-12 | Remove an item from the basket                                                           | Basket         | 3   | 4   | 12   |
| US-13 | Keep my guest basket when I log in                                                       | Basket         | 4   | 4   | 16   |
| US-14 | Basket quantities follow the rules (≥1, stock, per-user limit)                           | Basket         | 4   | 4   | 16   |
| US-15 | Manage my address book                                                                   | Checkout       | 3   | 4   | 12   |
| US-16 | Choose a delivery method                                                                 | Checkout       | 3   | 4   | 12   |
| US-17 | Pay with a saved card                                                                    | Checkout       | 4   | 5   | 20   |
| US-18 | Pay with my wallet                                                                       | Checkout       | 3   | 4   | 12   |
| US-19 | Manage saved payment cards                                                               | Checkout       | 3   | 4   | 12   |
| US-20 | Receive an order confirmation                                                            | Checkout       | 3   | 5   | 15   |
| US-21 | See my order history                                                                     | After purchase | 3   | 3   | 9    |
| US-22 | Track an order                                                                           | After purchase | 2   | 3   | 6    |
| US-23 | Guests cannot open account or admin pages                                                | Roles          | 3   | 4   | 12   |
| US-24 | Customers cannot open the administration page                                            | Roles          | 3   | 5   | 15   |
| US-25 | The admin can open the administration page                                               | Roles          | 2   | 4   | 8    |
| US-26 | A customer cannot read or change another customer's basket                               | Roles          | 5   | 5   | 25   |
| US-27 | A customer cannot read or change another customer's addresses and cards                  | Roles          | 4   | 5   | 20   |
| US-28 | A customer cannot see another customer's orders or profile                               | Roles          | 4   | 5   | 20   |
| US-29 | Customers cannot call admin-only endpoints                                               | Roles          | 4   | 5   | 20   |
| US-30 | API responses never expose secrets                                                       | Roles          | 4   | 4   | 16   |
| US-31 | Switch the shop language                                                                 | Localisation   | 2   | 3   | 6    |
| US-32 | Labels and prices display correctly in English and German                                | Localisation   | 2   | 3   | 6    |
| US-33 | Every declared page loads without console errors or broken links                         | Non-functional | 3   | 4   | 12   |
| US-34 | Pages meet WCAG 2.2 AA automated rules                                                   | Non-functional | 4   | 3   | 12   |
| US-35 | Login and checkout work with the keyboard alone                                          | Non-functional | 3   | 4   | 12   |
| US-36 | Page layout stays visually stable                                                        | Non-functional | 3   | 2   | 6    |
| US-37 | The search API stays fast under load                                                     | Non-functional | 3   | 4   | 12   |
| US-38 | Key pages load fast (LCP, CLS, TBT)                                                      | Non-functional | 3   | 3   | 9    |
| US-39 | The shop sends baseline security headers and has no unreviewed high or medium ZAP alerts | Non-functional | 4   | 4   | 16   |
| US-40 | The shop degrades gracefully when APIs fail or the network is slow                       | Non-functional | 3   | 3   | 9    |

## Acceptance criteria

Short Given / When / Then statements. "Customer" means a fresh account created for the test run; "another customer"
is a second, independent account (persona `customerB`). Known defects of Juice Shop 20.2.0 that break a criterion are
listed with the story; their tests assert the criterion and are marked as expected failures (see
[bugs](bugs/README.md)).

### Account

**US-01 Register an account.** Given a guest on the registration page, when they submit a new e-mail address, a valid
password twice and a security question with an answer, then the account exists and they can log in with it. A second
registration with the same e-mail address is refused.

**US-02 Log in, see my account, log out.** Given a registered customer, when they log in with the right password, then
the header shows their account and their basket. A wrong password or an unknown e-mail address shows one generic
error. When they log out, account pages are no longer reachable.

**US-03 Registration rules.** Given the registration form, when the e-mail address is malformed, the password is
shorter than 5 or longer than 40 characters, or the repeat does not match, then the form shows a message and does not
submit; the API refuses the same input. Known defect: [JS-010](bugs/JS-010-registration-server-validation.md).
Related: [JS-018](bugs/JS-018-registration-role-assignment.md) (a registration must never set a role).

**US-04 Change my password.** Given a logged-in customer, when they give the correct current password and a matching
new password, then only the new password works afterwards. A wrong current password, a missing current password or a
mismatched repeat changes nothing. Known defects: [JS-007](bugs/JS-007-password-change-get.md),
[JS-008](bugs/JS-008-password-change-no-current.md).

**US-05 Reset my password.** Given a guest on the forgot-password page, when they enter their e-mail address, then
their own security question is shown; when they answer it correctly and give a new password twice, then the new
password works. A wrong answer changes nothing and the old password still works. This holds for any valid e-mail
address, including ones with `+`. Nobody but the account holder can set or change the security answer. Known
defects: [JS-022](bugs/JS-022-reset-plus-email.md) (UI only), [JS-025](bugs/JS-025-security-answer-takeover.md).

### Catalogue

**US-06 Search products.** Given the catalogue, when a guest searches for a term, then only matching products are
listed, with name and price, and the result count matches the API. A term with no match shows an empty result, not an
error.

**US-07 View product details.** Given a search result, when the shopper opens a product, then a dialog shows its name,
description, price and image, and it can be closed with the keyboard.

**US-08 Read product reviews.** Given a product with reviews, when the shopper opens its details, then each review
shows its author and text.

**US-09 Write a product review.** Given a logged-in customer on a product, when they submit a review, then it appears
under their own e-mail address. Guests cannot post reviews, and nobody can post under another author's name. Known
defect: [JS-011](bugs/JS-011-guest-review-forgery.md).

### Basket

**US-10 Add to basket.** Given a logged-in customer, when they add a product, then a confirmation appears, the header
badge count goes up by one and the basket lists the product. Adding a product already in the basket raises its
quantity. Known defect: [JS-006](bugs/JS-006-duplicate-item-500.md) (API only).

**US-11 Change quantity.** Given a basket item, when the customer increases or decreases its quantity, then the line
total and basket total update.

**US-12 Remove an item.** Given a basket item, when the customer removes it, then it disappears and the totals and
badge update.

**US-13 Guest basket merge.** Given a guest who added products to a guest basket, when they log in, then those
products are in the customer's basket and nothing is lost or duplicated.

**US-14 Quantity rules.** Given a basket item, when the quantity is set below 1, above the stock, or above the
per-user limit for that product (5 for Apple Juice in Juice Shop), then the change is refused with a clear message
and the stored quantity is unchanged. Known defect: [JS-005](bugs/JS-005-quantity-not-validated.md).

### Checkout

**US-15 Address book.** Given a logged-in customer, when they add, edit or delete an address, then the saved address
list shows the change, and checkout offers only their own addresses.

**US-16 Delivery method.** Given checkout with an address chosen, when the customer picks a delivery method, then its
price and estimated delivery appear in the order summary.

**US-17 Pay with a saved card.** Given a basket, an address and a delivery method, when the customer pays with a saved
card, then the order is placed and the basket is empty.

**US-18 Pay with my wallet.** Given a wallet balance at least as large as the order total, when the customer pays with
the wallet, then the order is placed and the balance goes down by the total. A balance that is too low is refused with
a clear message and nothing is charged. Known defect: [JS-020](bugs/JS-020-wallet-overdraw-500.md).

**US-19 Manage saved cards.** Given a logged-in customer, when they add or remove a card, then the list shows only
their cards, with all but the last four digits masked.

**US-20 Order confirmation.** Given a successful payment, when the confirmation page opens, then it shows an order id,
the products, the delivery address and the total. An empty basket cannot be checked out. Known defect:
[JS-012](bugs/JS-012-empty-basket-checkout.md) (API only).

### After purchase

**US-21 Order history.** Given a customer with a placed order, when they open order history, then the order is listed
with its id, products and total. Other customers' orders are not.

**US-22 Track an order.** Given an order id from the customer's history, when they track it, then its delivery status
and products are shown.

### Roles and access

**US-23 Guests and account pages.** Given a guest, when they open an account page (basket, address book, order
history, saved cards) or the administration page, then they are sent to login or shown no data, and the matching API
calls answer 401.

**US-24 Customers and administration.** Given a logged-in customer, when they open the administration page, then it
does not render and admin data is not loaded. Known defect:
[JS-024](bugs/JS-024-authentication-details-exposed.md) (API only).

**US-25 Admin and administration.** Given the seeded admin, when they open the administration page, then the list of
registered users and customer feedback is shown. The admin account is only read, never changed.

**US-26 Basket isolation.** Given two customers, when one requests or changes the other's basket or basket items
through the API, then the request is refused and nothing changes. Known defects:
[JS-001](bugs/JS-001-basket-idor-read.md), [JS-002](bugs/JS-002-basket-item-idor-write.md).

**US-27 Address and card isolation.** Given two customers, when one requests, changes or deletes the other's address
or card through the API, then the request is refused.

**US-28 Order and profile isolation.** Given two customers, when one requests the other's orders, profile or the user
list, then the request is refused. Known defects: [JS-003](bugs/JS-003-user-list-exposed.md),
[JS-004](bugs/JS-004-user-profile-idor.md).

**US-29 Admin-only endpoints.** Given a customer or a guest, when they call an admin-only endpoint (user list, all
orders, catalogue changes, role assignment), then the request is refused with 401 or 403. Known defects:
[JS-003](bugs/JS-003-user-list-exposed.md), [JS-017](bugs/JS-017-product-tampering.md),
[JS-018](bugs/JS-018-registration-role-assignment.md), [JS-024](bugs/JS-024-authentication-details-exposed.md).

**US-30 No secrets in responses.** Given any API response a customer or guest can get, when its body or token is
inspected, then it holds no password, password hash, TOTP secret, membership token or answer to a challenge it
poses. Known defects:
[JS-007](bugs/JS-007-password-change-get.md), [JS-009](bugs/JS-009-memories-leak-hashes.md),
[JS-019](bugs/JS-019-token-password-hash.md), [JS-021](bugs/JS-021-user-list-deluxe-tokens.md),
[JS-026](bugs/JS-026-captcha-answer-exposed.md).

### Localisation

**US-31 Switch language.** Given any page, when the shopper picks German from the language menu, then the interface
switches to German and the choice survives a reload.

**US-32 Labels and prices.** Given English and then German, when the shopper views the catalogue and basket, then key
labels are translated and prices show the same amount with the locale's format.

### Non-functional

**US-33 Page health.** Given every page the target pack declares, when it loads, then the ready element appears, the
console shows no unexpected errors and every same-origin link on it resolves.

**US-34 Automated accessibility.** Given the pages marked for accessibility, when axe runs with the WCAG 2.0, 2.1 and
2.2 A/AA rules, then no violation exists beyond the recorded baseline (the baseline can only shrink). Known defect:
[JS-013](bugs/JS-013-icon-buttons-without-names.md).

**US-35 Keyboard only.** Given the login form and checkout, when a user uses only the keyboard, then every control is
reachable in a logical order, focus is always visible and nothing traps focus.

**US-36 Visual stability.** Given the pages marked for visual checks, when they render on Desktop Chromium and
Pixel 7, then masked screenshots match the reviewed baselines.

**US-37 Search under load.** Given 25 virtual users searching, when the load profile runs, then p95 latency stays under
800 ms and errors under 1%. The breaking point is recorded in the performance report.

**US-38 Page speed.** Given the pages marked for performance, when Lighthouse CI measures them, then LCP is within
2.5 s and CLS and total blocking time stay within the budgets in `perf/lighthouse/lighthouserc.json`.

**US-39 Security baseline.** Given any page or API response, then it carries `Content-Security-Policy`,
`X-Content-Type-Options`, `X-Frame-Options` (or `frame-ancestors`) and `Referrer-Policy`, and does not allow any origin
by wildcard; every high or medium ZAP alert is triaged in `security/zap/rules.tsv`. Known defects:
[JS-014](bugs/JS-014-missing-csp.md), [JS-015](bugs/JS-015-wildcard-cors.md),
[JS-016](bugs/JS-016-missing-referrer-policy.md).

**US-40 Graceful degradation.** Given search and the basket, when their API calls fail with 500, time out, run on a
slow network or go offline, then the page stays usable, shows a message instead of breaking, and recovers when the
network returns.
