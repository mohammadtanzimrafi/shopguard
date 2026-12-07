# JS-001 A customer can read another customer's basket

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S1 Critical                                                                                                                |
| Priority    | P1                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-26                                                                                                                      |
| OWASP       | A01:2025 Broken Access Control · API1:2023 Broken Object Level Authorization                                               |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/access-control.spec.ts` (`DEFECTS.basketRead`)                                               |

## Preconditions

Two signed-in customers, A and B, each with their own basket.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
# Customer A asks for customer B's basket.
curl -s -w '\nHTTP %{http_code}\n' "$BASE/rest/basket/$BID_B" -H "Authorization: Bearer $TOKEN_A"
```

## Expected

HTTP 403 (or 404). A basket is visible only to its owner.

## Actual

HTTP 200 with customer B's basket. `UserId` in the body is B's id, not A's.

## Evidence

```text
customer A: id=51 basket=30 (sg+forkc-2-a@shopguard.test)
customer B: id=52 basket=31 (sg+forkc-2-b@shopguard.test)
{"status":"success","data":{"id":31,"coupon":null,"UserId":52,"createdAt":"2026-12-07T12:24:21.560Z","updatedAt":"2026-12-07T12:24:21.560Z","Products":[]}}
HTTP 200
```

## Impact

Basket ids are small sequential integers, so any customer can enumerate every basket in the shop and see what other
people intend to buy. Combined with [JS-002](JS-002-basket-item-idor-write.md) the same customer can also change them.
