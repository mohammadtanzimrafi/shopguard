# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: targets/juice-shop/tests/a11y/button-names.spec.ts >> Icon buttons have accessible names >> in the basket
- Location: targets/juice-shop/tests/a11y/button-names.spec.ts:16:3

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 5

- Array []
+ Array [
+   ".content-align.cdk-column-quantity.mat-column-quantity > .mdc-icon-button.mat-mdc-icon-button[mat-icon-button=\"\"]:nth-child(1)",
+   ".content-align.cdk-column-quantity.mat-column-quantity > .mdc-icon-button.mat-mdc-icon-button[mat-icon-button=\"\"]:nth-child(3)",
+   ".cdk-column-remove.mat-column-remove > .mdc-icon-button.mat-mdc-icon-button[mat-icon-button=\"\"]",
+ ]
```

# Page snapshot

```yaml
- generic [ref=e4]:
  - generic [ref=e7]:
    - button "Open Sidenav" [ref=e8] [cursor=pointer]:
      - img [aria-hidden] [ref=e9]: menu
    - button "Back to homepage" [ref=e12]:
      - generic [ref=e14]:
        - img "OWASP Juice Shop" [ref=e15]
        - generic [ref=e16]: OWASP Juice Shop
    - generic "Click to search" [ref=e20]:
      - button "Open search" [ref=e21] [cursor=pointer]:
        - img [aria-hidden] [ref=e22]: search
      - generic:
        - img [aria-hidden] [ref=e25]: search
        - textbox [ref=e26]
        - button "Close search" [ref=e27] [cursor=pointer]:
          - img [aria-hidden] [ref=e28]: close
    - generic [ref=e31]:
      - button "Show/hide account menu" [ref=e32]:
        - img [aria-hidden] [ref=e33]: account_circle
        - generic [ref=e34]: Account
      - button "Show the shopping cart" [ref=e37]:
        - img [aria-hidden] [ref=e38]: shopping_cart
        - generic [ref=e39]:
          - text: Your Basket
          - generic [ref=e40]: "1"
      - button "Language selection menu" [ref=e43]:
        - img [aria-hidden] [ref=e44]: language
        - generic [ref=e45]: EN
  - generic [ref=e50]:
    - generic [ref=e51]:
      - heading "Your Basket (sg+20261222-023559-nightly-14-w2-101@shopguard.test)" [level=1] [ref=e52]
      - table [ref=e53]:
        - row [ref=e54]
        - row [ref=e55]:
          - cell [ref=e56]:
            - img "Banana Juice (1000ml)" [ref=e57]
          - cell "Banana Juice (1000ml)" [ref=e58]
          - cell "1" [ref=e59]:
            - button [ref=e60] [cursor=pointer]:
              - img [aria-hidden] [ref=e61]: minus-square
            - button [ref=e66] [cursor=pointer]:
              - img [aria-hidden] [ref=e67]: plus-square
          - cell "1.99¤" [ref=e71]
          - cell [ref=e72]:
            - button [ref=e73] [cursor=pointer]:
              - img [aria-hidden] [ref=e74]: trash-alt
      - generic [ref=e78]: "Total Price: 1.99¤"
    - button [ref=e79]:
      - generic [ref=e80]:
        - img [aria-hidden] [ref=e81]: cart-arrow-down
        - text: Checkout
    - generic [ref=e85]: You will gain 0 Bonus Points from this order!
```

# Test source

```ts
  1  | import AxeBuilder from '@axe-core/playwright';
  2  | import type { Page } from '@playwright/test';
  3  | import { knownDefect, meta } from '@shopguard/core';
  4  | import { PRODUCTS } from '../../data/factories';
  5  | import { expect, test } from '../../fixtures';
  6  | import { DEFECTS } from '../../known-defects';
  7  | 
  8  | /** Selectors of the buttons inside a region that axe reports as having no accessible name. */
  9  | async function unnamedButtons(page: Page, region: string): Promise<string[]> {
  10 |   const { violations } = await new AxeBuilder({ page }).include(region).withRules(['button-name']).analyze();
  11 |   return violations.flatMap((violation) => violation.nodes.map((node) => node.target.join(' ')));
  12 | }
  13 | 
  14 | // The generic a11y scan visits pages without data, so these icon buttons only appear here.
  15 | test.describe('Icon buttons have accessible names', () => {
  16 |   test(
  17 |     'in the basket',
  18 |     meta({ story: 'US-34', tags: ['@a11y', '@regression'] }),
  19 |     async ({ shopAs, freshCustomer, seed }) => {
  20 |       knownDefect(DEFECTS.iconButtonNames);
  21 |       const customer = await freshCustomer();
  22 |       await seed.basketItem(customer, PRODUCTS.bananaJuice.id);
  23 |       const shop = await shopAs(customer);
  24 |       await shop.basket.open();
  25 |       await expect(shop.basket.rows).toHaveCount(1);
  26 | 
> 27 |       expect(await unnamedButtons(shop.page, 'app-purchase-basket')).toEqual([]);
     |                                                                      ^ Error: expect(received).toEqual(expected) // deep equality
  28 |     },
  29 |   );
  30 | 
  31 |   test(
  32 |     'in the address book',
  33 |     meta({ story: 'US-34', tags: ['@a11y', '@regression'] }),
  34 |     async ({ shopAs, freshCustomer, seed }) => {
  35 |       knownDefect(DEFECTS.iconButtonNames);
  36 |       const customer = await freshCustomer();
  37 |       const address = await seed.address(customer);
  38 |       const shop = await shopAs(customer);
  39 |       await shop.savedAddresses.open();
  40 |       await expect(shop.savedAddresses.address(address.fullName)).toBeVisible();
  41 | 
  42 |       expect(await unnamedButtons(shop.page, 'app-saved-address')).toEqual([]);
  43 |     },
  44 |   );
  45 | });
  46 | 
```