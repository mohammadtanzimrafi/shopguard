# JS-028 On phones the order history covers the "Track Your Order" button

| Field       | Value                                                                                                                                        |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S2 Major                                                                                                                                     |
| Priority    | P2                                                                                                                                           |
| Status      | Triaged: a genuine defect, not a planted training flaw; tracked as a known defect until fixed upstream                                       |
| Story       | US-22                                                                                                                                        |
| Environment | Juice Shop 20.2.0 release package (the version `sut.json` pins); Playwright 1.65.2 device profiles Pixel 7 (Chromium) and iPhone 14 (WebKit) |
| Tracked by  | `tests/e2e/orders.spec.ts` › "an order can be tracked from the order history", on the mobile projects (`DEFECTS.mobileTrackOrder`)           |

## Preconditions

A signed-in customer with one placed order, and a phone-sized screen (412 × 839 and 390 × 664 CSS pixels were
tested). Desktop widths are not affected.

## Steps to reproduce

Arrange the order through the API:

```bash
source docs/bugs/repro-env.sh
H=(-H "Authorization: Bearer $TOKEN_A" -H 'Content-Type: application/json')
ADDRESS=$(curl -s -X POST "$BASE/api/Addresss" "${H[@]}" -d '{"fullName":"Repro Customer","mobileNum":5550100,
  "zipCode":"12345","streetAddress":"1 Test Street","city":"Testville","state":"TS","country":"Testland"}' | jget data.id)
CARD=$(curl -s -X POST "$BASE/api/Cards" "${H[@]}" \
  -d '{"fullName":"Repro Customer","cardNum":4111111111111111,"expMonth":12,"expYear":2090}' | jget data.id)
curl -s -o /dev/null -X POST "$BASE/api/BasketItems" "${H[@]}" -d "{\"BasketId\":\"$BID_A\",\"ProductId\":1,\"quantity\":1}"
curl -s -X POST "$BASE/rest/basket/$BID_A/checkout" "${H[@]}" \
  -d "{\"orderDetails\":{\"paymentId\":$CARD,\"addressId\":$ADDRESS,\"deliveryMethodId\":3}}"
echo "sign in as $EMAIL_A with password $PASSWORD"
```

Then on a phone, or in the browser's device toolbar with a phone profile:

1. Sign in with the printed account and open `/#/order-history`.
2. Tap the truck icon ("Track Your Order") next to the order.

## Expected

The tracking page `/#/track-result?id=<order id>` opens, as it does on a desktop screen.

## Actual

Nothing happens. The order header's columns overlap on a narrow screen: the order id runs into the total, "In
Transit" runs into the bonus, and a `note` icon from the neighbouring column lies over the tracking button. The tap
lands on that icon.

## Evidence

Tap at the centre of the button, 2026-12-08, same order on each device:

```text
Pixel 7         button at x=282 y=173 (40×40)   element at centre: MAT-ICON "note", outside the button → URL stays /#/order-history
iPhone 14       button at x=263 y=173 (40×40)   element at centre: MAT-ICON "note", outside the button → URL stays /#/order-history
Desktop Chrome  button at x=1028 y=174 (40×40)  element at centre: MAT-ICON "local_shipping", inside  → /#/track-result?id=…
```

Playwright reports the same: `<mat-icon>note</mat-icon> from <div class="col col-5 align-end"> subtree intercepts
pointer events`.

## Impact

Customers on phones cannot track their orders from the order history, the only place the app links to tracking.
