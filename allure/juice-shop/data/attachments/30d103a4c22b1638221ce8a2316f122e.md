# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: suites/generic/visual/visual.spec.ts >> OWASP Juice Shop: visual layout >> home matches its baseline
- Location: suites/generic/visual/visual.spec.ts:18:5

# Error details

```
Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-pixel-7/home.png, writing actual.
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
    - generic [ref=e44]:
      - article [ref=e47]:
        - button "Click for more information about the product" [ref=e48]:
          - img "Apple Juice (1000ml)" [ref=e50] [cursor=pointer]
          - generic [ref=e51]: Apple Juice (1000ml)
        - generic [ref=e53]:
          - generic [ref=e54]: 1.99¤
          - button "Add to Basket" [ref=e55]:
            - img [aria-hidden] [ref=e56]: add_shopping_cart
      - article [ref=e62]:
        - button "Click for more information about the product" [ref=e63]:
          - img "Apple Pomace" [ref=e65] [cursor=pointer]
          - generic [ref=e66]: Apple Pomace
        - generic [ref=e68]:
          - generic [ref=e69]: 0.89¤
          - button "Add to Basket" [ref=e70]:
            - img [aria-hidden] [ref=e71]: add_shopping_cart
      - article [ref=e77]:
        - button "Click for more information about the product" [ref=e78]:
          - img "Banana Juice (1000ml)" [ref=e80] [cursor=pointer]
          - generic [ref=e81]: Banana Juice (1000ml)
        - generic [ref=e83]:
          - generic [ref=e84]: 1.99¤
          - button "Add to Basket" [ref=e85]:
            - img [aria-hidden] [ref=e86]: add_shopping_cart
      - article [ref=e92]:
        - button "Click for more information about the product" [ref=e93]:
          - img "Basil Smoothie" [ref=e95] [cursor=pointer]
          - generic [ref=e96]: Basil Smoothie
        - generic [ref=e98]:
          - generic [ref=e99]: 2.99¤
          - button "Add to Basket" [ref=e100]:
            - img [aria-hidden] [ref=e101]: add_shopping_cart
      - article [ref=e107]:
        - button "Click for more information about the product" [ref=e108]:
          - img "Berry Juice (1000ml)" [ref=e110] [cursor=pointer]
          - generic [ref=e111]: Berry Juice (1000ml)
        - generic [ref=e113]:
          - generic [ref=e114]: 3.49¤
          - button "Add to Basket" [ref=e115]:
            - img [aria-hidden] [ref=e116]: add_shopping_cart
      - article [ref=e122]:
        - complementary [ref=e123]: Only 1 left
        - button "Click for more information about the product" [ref=e124]:
          - img "Best Juice Shop Salesman Artwork" [ref=e126] [cursor=pointer]
          - generic [ref=e127]: Best Juice Shop Salesman Artwork
        - generic [ref=e129]:
          - generic [ref=e130]: 5000¤
          - button "Add to Basket" [ref=e131]:
            - img [aria-hidden] [ref=e132]: add_shopping_cart
      - article [ref=e138]:
        - button "Click for more information about the product" [ref=e139]:
          - img "Bragă (500ml)" [ref=e141] [cursor=pointer]
          - generic [ref=e142]: Bragă (500ml)
        - generic [ref=e144]:
          - generic [ref=e145]: 2.49¤
          - button "Add to Basket" [ref=e146]:
            - img [aria-hidden] [ref=e147]: add_shopping_cart
      - article [ref=e153]:
        - button "Click for more information about the product" [ref=e154]:
          - img "Carrot Juice (1000ml)" [ref=e156] [cursor=pointer]
          - generic [ref=e157]: Carrot Juice (1000ml)
        - generic [ref=e159]:
          - generic [ref=e160]: 2.99¤
          - button "Add to Basket" [ref=e161]:
            - img [aria-hidden] [ref=e162]: add_shopping_cart
      - article [ref=e168]:
        - button "Click for more information about the product" [ref=e169]:
          - img "Dragonfruit Juice (500ml)" [ref=e171] [cursor=pointer]
          - generic [ref=e172]: Dragonfruit Juice (500ml)
        - generic [ref=e174]:
          - generic [ref=e175]: 3.99¤
          - button "Add to Basket" [ref=e176]:
            - img [aria-hidden] [ref=e177]: add_shopping_cart
      - article [ref=e183]:
        - button "Click for more information about the product" [ref=e184]:
          - img "Eggfruit Juice (500ml)" [ref=e186] [cursor=pointer]
          - generic [ref=e187]: Eggfruit Juice (500ml)
        - generic [ref=e189]:
          - generic [ref=e190]: 8.99¤
          - button "Add to Basket" [ref=e191]:
            - img [aria-hidden] [ref=e192]: add_shopping_cart
      - article [ref=e198]:
        - button "Click for more information about the product" [ref=e199]:
          - img "Elderflower Cordial (500ml)" [ref=e201] [cursor=pointer]
          - generic [ref=e202]: Elderflower Cordial (500ml)
        - generic [ref=e204]:
          - generic [ref=e205]: 3.29¤
          - button "Add to Basket" [ref=e206]:
            - img [aria-hidden] [ref=e207]: add_shopping_cart
      - article [ref=e213]:
        - button "Click for more information about the product" [ref=e214]:
          - img "Fruit Press" [ref=e216] [cursor=pointer]
          - generic [ref=e217]: Fruit Press
        - generic [ref=e219]:
          - generic [ref=e220]: 89.99¤
          - button "Add to Basket" [ref=e221]:
            - img [aria-hidden] [ref=e222]: add_shopping_cart
      - article [ref=e228]:
        - button "Click for more information about the product" [ref=e229]:
          - img "Grape Juice (1000ml)" [ref=e231] [cursor=pointer]
          - generic [ref=e232]: Grape Juice (1000ml)
        - generic [ref=e234]:
          - generic [ref=e235]: 2.99¤
          - button "Add to Basket" [ref=e236]:
            - img [aria-hidden] [ref=e237]: add_shopping_cart
      - article [ref=e243]:
        - button "Click for more information about the product" [ref=e244]:
          - img "Green Smoothie" [ref=e246] [cursor=pointer]
          - generic [ref=e247]: Green Smoothie
        - generic [ref=e249]:
          - generic [ref=e250]: 1.99¤
          - button "Add to Basket" [ref=e251]:
            - img [aria-hidden] [ref=e252]: add_shopping_cart
      - article [ref=e258]:
        - complementary [ref=e259]: Only 1 left
        - button "Click for more information about the product" [ref=e260]:
          - img "Juice Shop \"Permafrost\" 2020 Edition" [ref=e262] [cursor=pointer]
          - generic [ref=e263]: Juice Shop "Permafrost" 2020 Edition
        - generic [ref=e265]:
          - generic [ref=e266]: 9999.99¤
          - button "Add to Basket" [ref=e267]:
            - img [aria-hidden] [ref=e268]: add_shopping_cart
    - group [ref=e272]:
      - generic [ref=e274]:
        - generic [ref=e275]:
          - generic [aria-hidden] [ref=e276]: "Items per page:"
          - combobox "Items per page:" [ref=e281] [cursor=pointer]:
            - generic [ref=e282]: "15"
        - generic [ref=e290]:
          - status [ref=e291]: 1 – 15 of 46
          - button "Previous page" [disabled] [ref=e292]
          - button "Next page" [ref=e297] [cursor=pointer]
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
     |         ^ Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-pixel-7/home.png, writing actual.
  29 |       },
  30 |     );
  31 |   }
  32 | });
  33 | 
```