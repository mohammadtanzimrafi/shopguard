# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: targets/juice-shop/tests/e2e/privacy.spec.ts >> Privacy in the browser >> the token the browser keeps after login carries no secrets
- Location: targets/juice-shop/tests/e2e/privacy.spec.ts:71:3

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 3

- Array []
+ Array [
+   "password",
+ ]
```

# Page snapshot

```yaml
- generic [ref=e4]:
  - generic [ref=e7]:
    - button "Open Sidenav" [ref=e8] [cursor=pointer]:
      - img [aria-hidden] [ref=e9]: menu
    - button "Back to homepage" [ref=e12]:
      - img "OWASP Juice Shop" [ref=e15]
    - generic "Click to search" [ref=e19]:
      - button "Open search" [ref=e20] [cursor=pointer]:
        - img [aria-hidden] [ref=e21]: search
      - generic:
        - img [aria-hidden] [ref=e24]: search
        - textbox [ref=e25]
        - button "Close search" [ref=e26] [cursor=pointer]:
          - img [aria-hidden] [ref=e27]: close
    - generic [ref=e30]:
      - button "Show the shopping cart" [ref=e31]:
        - img [aria-hidden] [ref=e32]: shopping_cart
        - generic: "0"
      - button "Language selection menu" [ref=e36]:
        - img [aria-hidden] [ref=e37]: language
  - main [ref=e41]:
    - generic [ref=e42]: All Products
    - group [ref=e44]:
      - generic [ref=e46]:
        - generic [ref=e47]:
          - generic [aria-hidden] [ref=e48]: "Items per page:"
          - generic [ref=e49]: "15"
        - generic [ref=e50]:
          - status [ref=e51]: 0 of 0
          - button "Previous page" [disabled] [ref=e52]
          - button "Next page" [disabled] [ref=e57]
```

# Test source

```ts
  1  | import { knownDefect, meta } from '@shopguard/core';
  2  | import { PRODUCTS } from '../../data/factories';
  3  | import { leakedSecrets, tokenPayload } from '../../data/secrets';
  4  | import { expect, test } from '../../fixtures';
  5  | import { DEFECTS } from '../../known-defects';
  6  | 
  7  | // The browser-side half of the access-control and data-exposure stories: what one customer's
  8  | // pages show and keep must belong to that customer alone. The API suite covers the endpoints.
  9  | test.describe('Privacy in the browser', () => {
  10 |   test(
  11 |     "the basket page never shows another customer's basket",
  12 |     meta({ story: 'US-26', tags: ['@e2e', '@security'] }),
  13 |     async ({ shopAs, freshCustomer, seed }) => {
  14 |       knownDefect(DEFECTS.basketRead);
  15 |       const [alice, bob] = await Promise.all([freshCustomer(), freshCustomer()]);
  16 |       await Promise.all([
  17 |         seed.basketItem(alice, PRODUCTS.appleJuice.id),
  18 |         seed.basketItem(bob, PRODUCTS.bananaJuice.id),
  19 |       ]);
  20 |       const shop = await shopAs(alice);
  21 |       await shop.search.open();
  22 |       // The app reads the basket id from session storage; a tampered client points it at Bob's basket.
  23 |       await shop.page.evaluate((bid) => window.sessionStorage.setItem('bid', bid), String(bob.basketId));
  24 | 
  25 |       await shop.basket.open();
  26 | 
  27 |       // Alice's own item first, so the check waits for the basket to load instead of passing on an empty table.
  28 |       await expect(shop.basket.item(PRODUCTS.appleJuice.name).quantity).toHaveText('1');
  29 |       await expect(shop.basket.item(PRODUCTS.bananaJuice.name).quantity).toHaveCount(0);
  30 |     },
  31 |   );
  32 | 
  33 |   test(
  34 |     "the address book and saved cards list only the customer's own",
  35 |     meta({ story: 'US-27', tags: ['@e2e', '@security'] }),
  36 |     async ({ shopAs, freshCustomer, seed }) => {
  37 |       const [alice, bob] = await Promise.all([freshCustomer(), freshCustomer()]);
  38 |       const [ownAddress, otherAddress, ownCard, otherCard] = await Promise.all([
  39 |         seed.address(alice),
  40 |         seed.address(bob),
  41 |         seed.card(alice),
  42 |         seed.card(bob),
  43 |       ]);
  44 |       const shop = await shopAs(alice);
  45 | 
  46 |       await shop.savedAddresses.open();
  47 |       await expect(shop.savedAddresses.address(ownAddress.fullName)).toBeVisible();
  48 |       await expect(shop.savedAddresses.address(otherAddress.fullName)).toHaveCount(0);
  49 |       await shop.savedCards.open();
  50 | 
  51 |       await expect(shop.savedCards.card(ownCard.holder)).toBeVisible();
  52 |       await expect(shop.savedCards.card(otherCard.holder)).toHaveCount(0);
  53 |     },
  54 |   );
  55 | 
  56 |   test(
  57 |     "the order history lists only the customer's own orders",
  58 |     meta({ story: 'US-28', tags: ['@e2e', '@security'] }),
  59 |     async ({ shopAs, freshCustomer, seed }) => {
  60 |       const [alice, bob] = await Promise.all([freshCustomer(), freshCustomer()]);
  61 |       const [own, other] = await Promise.all([seed.order(alice), seed.order(bob)]);
  62 |       const shop = await shopAs(alice);
  63 | 
  64 |       await shop.orderHistory.open();
  65 | 
  66 |       await expect(shop.orderHistory.order(own.orderId)).toBeVisible();
  67 |       await expect(shop.orderHistory.order(other.orderId)).toHaveCount(0);
  68 |     },
  69 |   );
  70 | 
  71 |   test(
  72 |     'the token the browser keeps after login carries no secrets',
  73 |     meta({ story: 'US-30', tags: ['@e2e', '@security'] }),
  74 |     async ({ shopAs, freshCustomer }) => {
  75 |       knownDefect(DEFECTS.tokenPasswordHash);
  76 |       const customer = await freshCustomer();
  77 |       const shop = await shopAs('guest');
  78 |       await shop.login.open();
  79 | 
  80 |       await shop.login.signIn(customer.account.email, customer.account.password);
  81 |       await expect(shop.page).toHaveURL(/#\/search/);
  82 |       const token = await shop.page.evaluate(() => window.localStorage.getItem('token'));
  83 | 
> 84 |       expect(leakedSecrets(tokenPayload(token).data)).toEqual([]);
     |                                                       ^ Error: expect(received).toEqual(expected) // deep equality
  85 |     },
  86 |   );
  87 | });
  88 | 
```