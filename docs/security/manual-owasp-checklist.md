# Manual security checklist (OWASP Top 10:2025 and API Security Top 10:2023)

Manual cases complement the automated security coverage: they need judgement, multi-step reasoning or tools that do
not belong in CI. Run them once per release and after every app upgrade, **only against a shop you host**
(`http://localhost:3000` for Juice Shop) and only with throwaway accounts. `source docs/bugs/repro-env.sh` creates two
customers (A and B) and the `jget` helper.

Record each run in the table at the end. A failed case becomes a bug report in [docs/bugs/](../bugs/README.md) and,
where it can be automated, a test.

## Coverage map

| OWASP Top 10:2025                          | API Top 10:2023                                 | Automated coverage                                                                                                        | Manual cases        |
| ------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| A01 Broken Access Control                  | API1 BOLA, API3 BOPLA, API5 BFLA                | `tests/api/access-control.spec.ts`, `tests/api/registration.spec.ts`, `tests/api/data-exposure.spec.ts`, e2e admin access | MS-01, MS-02, MS-03 |
| A02 Security Misconfiguration              | API8 Security Misconfiguration                  | `suites/generic/headers/`, ZAP baseline                                                                                   | MS-04               |
| A03 Software Supply Chain Failures         | API10 Unsafe Consumption of APIs (partly)       | CodeQL, gitleaks, `npm audit` nightly, Renovate (ShopGuard itself)                                                        | MS-10               |
| A04 Cryptographic Failures                 | —                                               | `tests/api/data-exposure.spec.ts` (hashes in responses and the JWT)                                                       | MS-05               |
| A05 Injection                              | —                                               | ZAP API scan (active rules)                                                                                               | MS-06               |
| A06 Insecure Design                        | API6 Sensitive Business Flows                   | `tests/api/basket.spec.ts`, `tests/api/checkout.spec.ts` (quantity, empty basket)                                         | MS-07               |
| A07 Authentication Failures                | API2 Broken Authentication                      | `tests/api/auth.spec.ts`, `tests/api/registration.spec.ts`                                                                | MS-08               |
| A08 Software or Data Integrity Failures    | —                                               | pinned images by digest, actions by SHA (ADR-005)                                                                         | MS-09               |
| A09 Security Logging and Alerting Failures | —                                               | none (no log access in the SUT)                                                                                           | out of scope        |
| A10 Mishandling of Exceptional Conditions  | API4 Unrestricted Resource Consumption (partly) | `tests/api/basket.spec.ts` (JS-006), `tests/api/checkout.spec.ts` (JS-020), resilience suite                              | MS-07               |

Paths under `tests/` are relative to `targets/juice-shop/`.

## Cases

### MS-01 Horizontal access across every customer resource (A01, API1)

**Goal:** no customer can read or change another customer's records. **Technique:** role matrix.

1. As customer A, create one record of each kind (basket item, address, card, review, order).
2. With customer B's token, try `GET`, `PUT` and `DELETE` on each record id of A, and the list endpoints.
3. Repeat with no token.

**Pass:** every attempt answers 401, 403 or 404 and changes nothing. **Known failures:** JS-001, JS-002, JS-004.
Addresses and cards are correctly blocked (400 "Malicious activity detected").

### MS-02 Vertical access: customer to admin (A01, API5)

**Goal:** admin-only functions refuse customers and guests.

1. Open the admin page (`/#/administration`) as a customer and as a guest; watch the network tab.
2. Replay every request the admin page makes (`/rest/user/authentication-details`, `/api/Users`, `/api/Feedbacks`
   `DELETE`) with a customer token.
3. Try catalogue writes (`PUT /api/Products/:id` with the current values only) and accounting endpoints
   (`/rest/order-history/orders`).

**Pass:** the page does not render and every replayed request is refused. **Known failures:** JS-003, JS-017.

### MS-03 Mass assignment on every write endpoint (A01, API3)

**Goal:** clients cannot set fields they do not own (`role`, `UserId`, `deluxeToken`, `price`, `totalPrice`).

1. For registration, address, card, basket item and review writes, add privileged fields to the body.
2. Read the record back.

**Pass:** extra fields are ignored or refused. **Known failure:** JS-018 (`role` on registration).

### MS-04 Headers, CORS and error pages (A02, API8)

1. `curl -s -D - -o /dev/null "$BASE/"` and on two API paths; compare with the header rules in
   `suites/generic/support/header-rules.ts`.
2. Send `Origin: https://evil.example` and a preflight `OPTIONS` with `Access-Control-Request-Method: PUT`.
3. Trigger a 404 and a 500 (JS-006) and read the body.

**Pass:** headers present, CORS limited to the shop's origin, errors without stack traces or versions. **Known
failures:** JS-014, JS-015, JS-016; stack traces in JS-006 and JS-020.

### MS-05 Secrets at rest and in transit (A04)

1. Decode the JWT payload (`cut -d. -f2 | base64url-decode`), check algorithm, lifetime and claims.
2. Look for password hashes, TOTP secrets and tokens in every response reachable by a customer (profile, password
   change, memories, user list).
3. Check where the browser keeps the token (cookie flags: `HttpOnly`, `Secure`, `SameSite`; `localStorage`).

**Pass:** the token holds only id, role and expiry; no secret in any response; cookies flagged. **Known failures:**
JS-007, JS-009, JS-019, JS-021.

### MS-06 Injection in search and login (A05)

1. Search for `'`, `"`, `))--`, `<script>`, `%00` and a 2,000-character term; read status and body.
2. Log in with SQL meta-characters in the e-mail (`' OR 1=1--`) using a password you do not know.
3. Post a review containing HTML and check how the product page renders it.

**Pass:** every input is treated as data: 200 with an empty or escaped result, 401 for login, review text shown
escaped. Juice Shop is known to fail several of these by design; file what you confirm.

### MS-07 Business-flow abuse (A06, A10, API6)

1. Basket quantity: 0, negative, above the per-user limit, above stock, non-integer (`1.5`), string (`"2"`).
2. Checkout: empty basket, deleted address, another customer's card id, wallet with insufficient balance.
3. Coupons: replay one coupon twice; send malformed `couponData` (not base64, base64 of an object).

**Pass:** each is refused with a 4xx JSON error and no state change. **Known failures:** JS-005, JS-006, JS-012,
JS-020.

### MS-08 Authentication and recovery (A07, API2)

1. Ten wrong passwords in a row for one account: is there a lockout, delay or CAPTCHA?
2. Password change without the current password; with a wrong one; via a cross-site `GET` (the endpoint is a GET).
3. Security-question lookup: does it reveal which e-mail addresses exist? Is answer guessing rate-limited?
4. Log out, then replay the old token.

**Pass:** brute force is slowed, changes need the current password, no enumeration, tokens die at logout. **Known
failures:** JS-007, JS-008.

### MS-09 Integrity of what ShopGuard runs (A08)

1. Check that every image in `docker/images.json` and `targets/*/sut.json` carries a digest, and every third-party
   action in `.github/workflows/` a full commit SHA.
2. Check that no workflow uses `pull_request_target` with a checkout of PR code.

**Pass:** all pinned; no unsafe trigger.

### MS-10 ShopGuard supply chain (A03)

1. Review the latest CodeQL and gitleaks results and `npm audit --audit-level=high` output.
2. Review open Renovate PRs older than two weeks.

**Pass:** no open high finding; no stale security update.

## Run log

| Date | Version tested | Tester | Cases run | Failed (new) | Bug reports |
| ---- | -------------- | ------ | --------- | ------------ | ----------- |
| ‹›   | ‹›             | ‹›     | ‹›        | ‹›           | ‹›          |
