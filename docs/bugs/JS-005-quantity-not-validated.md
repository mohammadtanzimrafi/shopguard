# JS-005 Basket item quantity accepts zero and negative values

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S2 Major                                                                                                                   |
| Priority    | P2                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-14                                                                                                                      |
| OWASP       | A06:2025 Insecure Design · API6:2023 Unrestricted Access to Sensitive Business Flows                                       |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/basket.spec.ts` (`DEFECTS.quantityRules`)                                                    |

## Preconditions

One signed-in customer (A).

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
H=(-H "Authorization: Bearer $TOKEN_A" -H 'Content-Type: application/json')
ITEM=$(curl -s -X POST "$BASE/api/BasketItems" "${H[@]}" -d "{\"BasketId\":\"$BID_A\",\"ProductId\":1,\"quantity\":1}" | jget data.id)
# Boundary values on update...
curl -s -w '\nHTTP %{http_code}\n' -X PUT "$BASE/api/BasketItems/$ITEM" "${H[@]}" -d '{"quantity":0}'
curl -s -w '\nHTTP %{http_code}\n' -X PUT "$BASE/api/BasketItems/$ITEM" "${H[@]}" -d '{"quantity":-1}'
# ...and on create.
curl -s -w '\nHTTP %{http_code}\n' -X POST "$BASE/api/BasketItems" "${H[@]}" -d "{\"BasketId\":\"$BID_A\",\"ProductId\":6,\"quantity\":-2}"
# Contrast: the per-user limit (5 for product 1) is enforced.
curl -s -w '\nHTTP %{http_code}\n' -X PUT "$BASE/api/BasketItems/$ITEM" "${H[@]}" -d '{"quantity":6}'
```

## Expected

Quantities below 1 are rejected with HTTP 400, the same way the per-user limit is.

## Actual

Quantity 0, -1 and -2 are all stored (HTTP 200). The basket then lists Apple Juice with quantity -1 and Banana Juice
with quantity -2. Quantity 6 is correctly refused.

## Evidence

```text
{"status":"success","data":{"ProductId":1,"BasketId":37,"id":26,"quantity":0,...}}
HTTP 200
{"status":"success","data":{"ProductId":1,"BasketId":37,"id":26,"quantity":-1,...}}
HTTP 200
{"status":"success","data":{"id":27,"ProductId":6,"BasketId":"37","quantity":-2,...}}
HTTP 200
{"error":"You can order only up to 5 items of this product."}
HTTP 400
```

## Impact

A negative line reduces the basket total, so a customer can lower the price of the rest of the order. Zero-quantity
lines clutter the basket and the order.
