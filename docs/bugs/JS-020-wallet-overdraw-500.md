# JS-020 Paying more than the wallet balance returns HTTP 500 with an HTML error page

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                   |
| Priority    | P3                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-18                                                                                                                      |
| OWASP       | A10:2025 Mishandling of Exceptional Conditions                                                                             |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/checkout.spec.ts` (`DEFECTS.walletOverdraw500`)                                              |

## Preconditions

One signed-in customer (A) with a saved card, a saved address, 10.00 in the wallet and a basket worth more than that.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
H=(-H "Authorization: Bearer $TOKEN_A" -H 'Content-Type: application/json')
CARD=$(curl -s -X POST "$BASE/api/Cards" "${H[@]}" \
  -d '{"fullName":"Repro Customer","cardNum":4111111111111111,"expMonth":12,"expYear":2090}' | jget data.id)
ADDR=$(curl -s -X POST "$BASE/api/Addresss" "${H[@]}" -d '{"fullName":"Repro Customer","mobileNum":5550100,
  "zipCode":"12345","streetAddress":"1 Test Street","city":"Testville","state":"TS","country":"Testland"}' | jget data.id)
# Top the wallet up to 10.00 from the card, then put 5 x Orange Juice (2.99) = 14.95 in the basket.
curl -s -X PUT "$BASE/rest/wallet/balance" "${H[@]}" -d "{\"balance\":10,\"paymentId\":$CARD}"; echo
curl -s -o /dev/null -X POST "$BASE/api/BasketItems" "${H[@]}" -d "{\"BasketId\":\"$BID_A\",\"ProductId\":2,\"quantity\":5}"
# Pay with the wallet.
curl -s -D - -X POST "$BASE/rest/basket/$BID_A/checkout" "${H[@]}" \
  -d "{\"couponData\":\"bnVsbA==\",\"orderDetails\":{\"paymentId\":\"wallet\",\"addressId\":\"$ADDR\",\"deliveryMethodId\":\"3\"}}" \
  | grep -E '^HTTP/|^Content-Type|<title>'
# Nothing was charged and no order was created.
curl -s "$BASE/rest/wallet/balance" "${H[@]}"; echo
curl -s "$BASE/rest/order-history" "${H[@]}"; echo
```

## Expected

HTTP 402 or 400 with a JSON error such as `{"error":"Insufficient wallet balance"}`, which the UI can show.

## Actual

HTTP 500 with Express's default HTML error page and a stack trace. The outcome itself is right: the wallet keeps
10.00 and no order is created.

## Evidence

```text
{"status":"success","data":10}
HTTP/1.1 500 Internal Server Error
Content-Type: text/html; charset=utf-8
    <title>Error: Insufficient wallet balance.</title>
{"status":"success","data":10}
{"status":"success","data":[]}
```

## Impact

A normal business rule surfaces as a server error: monitoring counts it as an outage, clients cannot tell it apart
from a crash, and the stack trace discloses the install path
(`<install-dir>\build\routes\order.js:178:34`).
