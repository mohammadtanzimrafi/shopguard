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
- generic [active]:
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
            - generic [ref=e40]: "0"
        - button "Language selection menu" [ref=e43]:
          - img [aria-hidden] [ref=e44]: language
          - generic [ref=e45]: EN
    - main [ref=e49]:
      - generic [ref=e50]: All Products
      - generic [ref=e52]:
        - article [ref=e55]:
          - button "Click for more information about the product" [ref=e56]:
            - img "Apple Juice (1000ml)" [ref=e58] [cursor=pointer]
            - generic [ref=e59]: Apple Juice (1000ml)
          - generic [ref=e61]:
            - generic [ref=e62]: 1.99¤
            - button "Add to Basket" [ref=e63]:
              - img [aria-hidden] [ref=e64]: add_shopping_cart
        - article [ref=e70]:
          - button "Click for more information about the product" [ref=e71]:
            - img "Apple Pomace" [ref=e73] [cursor=pointer]
            - generic [ref=e74]: Apple Pomace
          - generic [ref=e76]:
            - generic [ref=e77]: 0.89¤
            - button "Add to Basket" [ref=e78]:
              - img [aria-hidden] [ref=e79]: add_shopping_cart
        - article [ref=e85]:
          - button "Click for more information about the product" [ref=e86]:
            - img "Banana Juice (1000ml)" [ref=e88] [cursor=pointer]
            - generic [ref=e89]: Banana Juice (1000ml)
          - generic [ref=e91]:
            - generic [ref=e92]: 1.99¤
            - button "Add to Basket" [ref=e93]:
              - img [aria-hidden] [ref=e94]: add_shopping_cart
        - article [ref=e100]:
          - button "Click for more information about the product" [ref=e101]:
            - img "Basil Smoothie" [ref=e103] [cursor=pointer]
            - generic [ref=e104]: Basil Smoothie
          - generic [ref=e106]:
            - generic [ref=e107]: 2.99¤
            - button "Add to Basket" [ref=e108]:
              - img [aria-hidden] [ref=e109]: add_shopping_cart
        - article [ref=e115]:
          - button "Click for more information about the product" [ref=e116]:
            - img "Berry Juice (1000ml)" [ref=e118] [cursor=pointer]
            - generic [ref=e119]: Berry Juice (1000ml)
          - generic [ref=e121]:
            - generic [ref=e122]: 3.49¤
            - button "Add to Basket" [ref=e123]:
              - img [aria-hidden] [ref=e124]: add_shopping_cart
        - article [ref=e130]:
          - complementary [ref=e131]: Only 1 left
          - button "Click for more information about the product" [ref=e132]:
            - img "Best Juice Shop Salesman Artwork" [ref=e134] [cursor=pointer]
            - generic [ref=e135]: Best Juice Shop Salesman Artwork
          - generic [ref=e137]:
            - generic [ref=e138]: 5000¤
            - button "Add to Basket" [ref=e139]:
              - img [aria-hidden] [ref=e140]: add_shopping_cart
        - article [ref=e146]:
          - button "Click for more information about the product" [ref=e147]:
            - img "Bragă (500ml)" [ref=e149] [cursor=pointer]
            - generic [ref=e150]: Bragă (500ml)
          - generic [ref=e152]:
            - generic [ref=e153]: 2.49¤
            - button "Add to Basket" [ref=e154]:
              - img [aria-hidden] [ref=e155]: add_shopping_cart
        - article [ref=e161]:
          - button "Click for more information about the product" [ref=e162]:
            - img "Carrot Juice (1000ml)" [ref=e164] [cursor=pointer]
            - generic [ref=e165]: Carrot Juice (1000ml)
          - generic [ref=e167]:
            - generic [ref=e168]: 2.99¤
            - button "Add to Basket" [ref=e169]:
              - img [aria-hidden] [ref=e170]: add_shopping_cart
        - article [ref=e176]:
          - button "Click for more information about the product" [ref=e177]:
            - img "Dragonfruit Juice (500ml)" [ref=e179] [cursor=pointer]
            - generic [ref=e180]: Dragonfruit Juice (500ml)
          - generic [ref=e182]:
            - generic [ref=e183]: 3.99¤
            - button "Add to Basket" [ref=e184]:
              - img [aria-hidden] [ref=e185]: add_shopping_cart
        - article [ref=e191]:
          - button "Click for more information about the product" [ref=e192]:
            - img "Eggfruit Juice (500ml)" [ref=e194] [cursor=pointer]
            - generic [ref=e195]: Eggfruit Juice (500ml)
          - generic [ref=e197]:
            - generic [ref=e198]: 8.99¤
            - button "Add to Basket" [ref=e199]:
              - img [aria-hidden] [ref=e200]: add_shopping_cart
        - article [ref=e206]:
          - button "Click for more information about the product" [ref=e207]:
            - img "Elderflower Cordial (500ml)" [ref=e209] [cursor=pointer]
            - generic [ref=e210]: Elderflower Cordial (500ml)
          - generic [ref=e212]:
            - generic [ref=e213]: 3.29¤
            - button "Add to Basket" [ref=e214]:
              - img [aria-hidden] [ref=e215]: add_shopping_cart
        - article [ref=e221]:
          - button "Click for more information about the product" [ref=e222]:
            - img "Fruit Press" [ref=e224] [cursor=pointer]
            - generic [ref=e225]: Fruit Press
          - generic [ref=e227]:
            - generic [ref=e228]: 89.99¤
            - button "Add to Basket" [ref=e229]:
              - img [aria-hidden] [ref=e230]: add_shopping_cart
        - article [ref=e236]:
          - button "Click for more information about the product" [ref=e237]:
            - img "Grape Juice (1000ml)" [ref=e239] [cursor=pointer]
            - generic [ref=e240]: Grape Juice (1000ml)
          - generic [ref=e242]:
            - generic [ref=e243]: 2.99¤
            - button "Add to Basket" [ref=e244]:
              - img [aria-hidden] [ref=e245]: add_shopping_cart
        - article [ref=e251]:
          - button "Click for more information about the product" [ref=e252]:
            - img "Green Smoothie" [ref=e254] [cursor=pointer]
            - generic [ref=e255]: Green Smoothie
          - generic [ref=e257]:
            - generic [ref=e258]: 1.99¤
            - button "Add to Basket" [ref=e259]:
              - img [aria-hidden] [ref=e260]: add_shopping_cart
        - article [ref=e266]:
          - complementary [ref=e267]: Only 1 left
          - button "Click for more information about the product" [ref=e268]:
            - img "Juice Shop \"Permafrost\" 2020 Edition" [ref=e270] [cursor=pointer]
            - generic [ref=e271]: Juice Shop "Permafrost" 2020 Edition
          - generic [ref=e273]:
            - generic [ref=e274]: 9999.99¤
            - button "Add to Basket" [ref=e275]:
              - img [aria-hidden] [ref=e276]: add_shopping_cart
      - group [ref=e280]:
        - generic [ref=e282]:
          - generic [ref=e283]:
            - generic [aria-hidden] [ref=e284]: "Items per page:"
            - combobox "Items per page:" [ref=e289] [cursor=pointer]:
              - generic [ref=e290]: "15"
          - generic [ref=e298]:
            - status [ref=e299]: 1 – 15 of 46
            - button "Previous page" [disabled] [ref=e300]
            - button "Next page" [ref=e305] [cursor=pointer]
  - generic: Click for more information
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