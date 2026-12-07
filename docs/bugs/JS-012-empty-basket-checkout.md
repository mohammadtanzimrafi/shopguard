# JS-012 Checking out an empty basket creates an order

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                   |
| Priority    | P3                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-20                                                                                                                      |
| OWASP       | A06:2025 Insecure Design · API6:2023 Unrestricted Access to Sensitive Business Flows                                       |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/checkout.spec.ts` (`DEFECTS.emptyCheckout`)                                                  |

## Preconditions

One signed-in customer (A) with an empty basket, a saved card and a saved address.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
H=(-H "Authorization: Bearer $TOKEN_A" -H 'Content-Type: application/json')
CARD=$(curl -s -X POST "$BASE/api/Cards" "${H[@]}" \
  -d '{"fullName":"Repro Customer","cardNum":4111111111111111,"expMonth":12,"expYear":2090}' | jget data.id)
ADDR=$(curl -s -X POST "$BASE/api/Addresss" "${H[@]}" -d '{"fullName":"Repro Customer","mobileNum":5550100,
  "zipCode":"12345","streetAddress":"1 Test Street","city":"Testville","state":"TS","country":"Testland"}' | jget data.id)
curl -s "$BASE/rest/basket/$BID_A" "${H[@]}" | jget data.Products
# couponData is base64 of the JSON literal null (no coupon); delivery method 3 is free standard delivery.
curl -s -w '\nHTTP %{http_code}\n' -X POST "$BASE/rest/basket/$BID_A/checkout" "${H[@]}" \
  -d "{\"couponData\":\"bnVsbA==\",\"orderDetails\":{\"paymentId\":\"$CARD\",\"addressId\":\"$ADDR\",\"deliveryMethodId\":\"3\"}}"
curl -s "$BASE/rest/order-history" "${H[@]}"
```

## Expected

HTTP 400: an order needs at least one item. The UI disables the checkout button for an empty basket; the API must
enforce the same rule.

## Actual

HTTP 200 with an order confirmation. Order history then shows an order with no products and a total of 0.

## Evidence

```text
[]
{"orderConfirmation":"0598-3bb8789d847ba920"}
HTTP 200
{"status":"success","data":[{"promotionalAmount":"0","paymentId":"13","addressId":"14","orderId":"0598-3bb8789d847ba920","delivered":false,"email":"sg+f*rkc-4-*@sh*pg**rd.t*st","totalPrice":0,"products":[],"bonus":0,"deliveryPrice":0,"eta":"5","_id":"ECDXMfs4pdHHf7fvg"}]}
```

## Impact

Empty orders pollute order history, fulfilment queues and sales figures. With a paid delivery method the customer is
charged for shipping nothing.
