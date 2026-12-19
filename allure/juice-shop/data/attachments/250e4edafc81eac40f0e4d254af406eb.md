# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: suites/generic/visual/visual.spec.ts >> OWASP Juice Shop: visual layout >> home matches its baseline
- Location: suites/generic/visual/visual.spec.ts:18:5

# Error details

```
Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-chromium/home.png, writing actual.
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
```

# Test source

```ts
  1  | import { currentTarget, expect, meta, pagesFor, requireCapability, test } from '@shopguard/core';
  2  | import { openDeclaredPage, personaOf, settle } from '../support/pages';
  3  | 
  4  | const target = currentTarget();
  5  | // Transient overlays are removed, not masked: a toast that may or may not appear must not shift the layout.
  6  | const transient = target.ui?.transientSelectors ?? [];
  7  | const hideTransient = transient.map((selector) => `${selector} { display: none !important; }`).join('\n');
  8  | // Fonts and anti-aliasing differ by OS, so baselines come only from the Playwright Linux image (R7).
  9  | const comparable = process.platform === 'linux' || process.env.SG_VISUAL_ANY_OS === '1';
  10 | 
  11 | test.describe(`${target.name}: visual layout`, () => {
  12 |   test.beforeEach(() => {
  13 |     requireCapability(target, 'visual');
  14 |     test.skip(!comparable, 'Visual baselines are Linux-only; set SG_VISUAL_ANY_OS=1 to compare on this OS anyway');
  15 |   });
  16 | 
  17 |   for (const spec of pagesFor(target, 'visual')) {
  18 |     test(
  19 |       `${spec.name} matches its baseline`,
  20 |       meta({ story: 'US-36', tags: ['@generic', '@visual'] }),
  21 |       async ({ pageAs }) => {
  22 |         const page = await pageAs(personaOf(spec));
  23 |         await openDeclaredPage(page, spec);
  24 |         await settle(page);
  25 | 
  26 |         await page.addStyleTag({ content: hideTransient });
  27 |         const mask = (spec.masks ?? []).map((selector) => page.locator(selector));
> 28 |         await expect(page).toHaveScreenshot(`${spec.name}.png`, { fullPage: true, mask });
     |         ^ Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-chromium/home.png, writing actual.
  29 |       },
  30 |     );
  31 |   }
  32 | });
  33 | 
```