# JS-013 Basket and address icon buttons have no accessible name

| Field       | Value                                                                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                                                            |
| Priority    | P2                                                                                                                                                                  |
| Status      | Known (by design)                                                                                                                                                   |
| Story       | US-34                                                                                                                                                               |
| Standard    | WCAG 2.2 SC 4.1.2 Name, Role, Value (level A); axe rule `button-name`                                                                                               |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b`; Chromium from `@playwright/test` 1.65.2 |
| Tracked by  | `suites/generic/a11y/` via the `a11y:button-name` match key (`DEFECTS.iconButtonNames`)                                                                             |

## Preconditions

A signed-in customer with at least one item in the basket and one saved address. The icon buttons only render when
the basket and address tables have rows: an empty basket shows no violation.

## Steps to reproduce

Arrange the data through the API:

```bash
source docs/bugs/repro-env.sh
H=(-H "Authorization: Bearer $TOKEN_A" -H 'Content-Type: application/json')
curl -s -o /dev/null -X POST "$BASE/api/BasketItems" "${H[@]}" -d "{\"BasketId\":\"$BID_A\",\"ProductId\":1,\"quantity\":1}"
curl -s -o /dev/null -X POST "$BASE/api/Addresss" "${H[@]}" -d '{"fullName":"Repro Customer","mobileNum":5550100,
  "zipCode":"12345","streetAddress":"1 Test Street","city":"Testville","state":"TS","country":"Testland"}'
echo "sign in as $EMAIL_A with password $PASSWORD"
```

Then in a browser:

1. Open `http://localhost:3000/#/login` and sign in with the printed account.
2. Open `/#/basket`. Wait until the Apple Juice row is visible.
3. Run axe (browser extension, or `npm run test:a11y`) with the `wcag2a` tag, or inspect the `-`, `+` and trash
   buttons in the row: each is a `<button mat-icon-button>` holding only an icon.
4. Open `/#/address/saved` and repeat for the edit and trash buttons in the address row.

A screen reader announces each of these as "button" with no name.

## Expected

Every button has an accessible name, for example `aria-label="Remove Apple Juice (1000ml) from basket"`.

## Actual

axe reports `button-name` (impact: critical) on 3 buttons per basket row and 2 per address row.

## Evidence

axe-core run on the pinned build, 2026-12-07:

```text
== basket
button-name critical Buttons must have discernible text
   .content-align.cdk-column-quantity.mat-column-quantity > .mdc-icon-button.mat-mdc-icon-button[mat-icon-button=""]:nth-child(1)
   .content-align.cdk-column-quantity.mat-column-quantity > .mdc-icon-button.mat-mdc-icon-button[mat-icon-button=""]:nth-child(3)
   .cdk-column-remove.mat-column-remove > .mdc-icon-button.mat-mdc-icon-button[mat-icon-button=""]
== address-book
button-name critical Buttons must have discernible text
   .cdk-column-Edit.mat-column-Edit > .mdc-icon-button.mat-mdc-icon-button[mat-icon-button=""]
   .cdk-column-Remove.mat-column-Remove > .mdc-icon-button.mat-mdc-icon-button[mat-icon-button=""]
```

The same scans also report `aria-required-children`, `color-contrast`, `label-content-name-mismatch` and `label`
violations on these pages. Those are recorded in the accessibility baseline
(`suites/generic/a11y/baselines/juice-shop.json`), not in this report.

## Impact

Screen-reader and voice-control users cannot change quantities, remove items or edit addresses: the controls exist
but have no name to announce or say.
