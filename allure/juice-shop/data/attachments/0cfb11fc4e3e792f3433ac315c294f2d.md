# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: suites/generic/visual/visual.spec.ts >> OWASP Juice Shop: visual layout >> search matches its baseline
- Location: suites/generic/visual/visual.spec.ts:18:5

# Error details

```
Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-pixel-7/search.png, writing actual.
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
    - generic [ref=e42]: Search Results - juice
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
          - img "Banana Juice (1000ml)" [ref=e65] [cursor=pointer]
          - generic [ref=e66]: Banana Juice (1000ml)
        - generic [ref=e68]:
          - generic [ref=e69]: 1.99¤
          - button "Add to Basket" [ref=e70]:
            - img [aria-hidden] [ref=e71]: add_shopping_cart
      - article [ref=e77]:
        - button "Click for more information about the product" [ref=e78]:
          - img "Berry Juice (1000ml)" [ref=e80] [cursor=pointer]
          - generic [ref=e81]: Berry Juice (1000ml)
        - generic [ref=e83]:
          - generic [ref=e84]: 3.49¤
          - button "Add to Basket" [ref=e85]:
            - img [aria-hidden] [ref=e86]: add_shopping_cart
      - article [ref=e92]:
        - complementary [ref=e93]: Only 1 left
        - button "Click for more information about the product" [ref=e94]:
          - img "Best Juice Shop Salesman Artwork" [ref=e96] [cursor=pointer]
          - generic [ref=e97]: Best Juice Shop Salesman Artwork
        - generic [ref=e99]:
          - generic [ref=e100]: 5000¤
          - button "Add to Basket" [ref=e101]:
            - img [aria-hidden] [ref=e102]: add_shopping_cart
      - article [ref=e108]:
        - button "Click for more information about the product" [ref=e109]:
          - img "Carrot Juice (1000ml)" [ref=e111] [cursor=pointer]
          - generic [ref=e112]: Carrot Juice (1000ml)
        - generic [ref=e114]:
          - generic [ref=e115]: 2.99¤
          - button "Add to Basket" [ref=e116]:
            - img [aria-hidden] [ref=e117]: add_shopping_cart
      - article [ref=e123]:
        - button "Click for more information about the product" [ref=e124]:
          - img "Dragonfruit Juice (500ml)" [ref=e126] [cursor=pointer]
          - generic [ref=e127]: Dragonfruit Juice (500ml)
        - generic [ref=e129]:
          - generic [ref=e130]: 3.99¤
          - button "Add to Basket" [ref=e131]:
            - img [aria-hidden] [ref=e132]: add_shopping_cart
      - article [ref=e138]:
        - button "Click for more information about the product" [ref=e139]:
          - img "Eggfruit Juice (500ml)" [ref=e141] [cursor=pointer]
          - generic [ref=e142]: Eggfruit Juice (500ml)
        - generic [ref=e144]:
          - generic [ref=e145]: 8.99¤
          - button "Add to Basket" [ref=e146]:
            - img [aria-hidden] [ref=e147]: add_shopping_cart
      - article [ref=e153]:
        - button "Click for more information about the product" [ref=e154]:
          - img "Fruit Press" [ref=e156] [cursor=pointer]
          - generic [ref=e157]: Fruit Press
        - generic [ref=e159]:
          - generic [ref=e160]: 89.99¤
          - button "Add to Basket" [ref=e161]:
            - img [aria-hidden] [ref=e162]: add_shopping_cart
      - article [ref=e168]:
        - button "Click for more information about the product" [ref=e169]:
          - img "Grape Juice (1000ml)" [ref=e171] [cursor=pointer]
          - generic [ref=e172]: Grape Juice (1000ml)
        - generic [ref=e174]:
          - generic [ref=e175]: 2.99¤
          - button "Add to Basket" [ref=e176]:
            - img [aria-hidden] [ref=e177]: add_shopping_cart
      - article [ref=e183]:
        - complementary [ref=e184]: Only 1 left
        - button "Click for more information about the product" [ref=e185]:
          - img "Juice Shop \"Permafrost\" 2020 Edition" [ref=e187] [cursor=pointer]
          - generic [ref=e188]: Juice Shop "Permafrost" 2020 Edition
        - generic [ref=e190]:
          - generic [ref=e191]: 9999.99¤
          - button "Add to Basket" [ref=e192]:
            - img [aria-hidden] [ref=e193]: add_shopping_cart
      - article [ref=e199]:
        - button "Click for more information about the product" [ref=e200]:
          - img "Lemon Juice (500ml)" [ref=e202] [cursor=pointer]
          - generic [ref=e203]: Lemon Juice (500ml)
        - generic [ref=e205]:
          - generic [ref=e206]: 2.99¤
          - button "Add to Basket" [ref=e207]:
            - img [aria-hidden] [ref=e208]: add_shopping_cart
      - article [ref=e214]:
        - button "Click for more information about the product" [ref=e215]:
          - img "Melon Juice (1000ml)" [ref=e217] [cursor=pointer]
          - generic [ref=e218]: Melon Juice (1000ml)
        - generic [ref=e220]:
          - generic [ref=e221]: 2.49¤
          - button "Add to Basket" [ref=e222]:
            - img [aria-hidden] [ref=e223]: add_shopping_cart
      - article [ref=e229]:
        - complementary [ref=e230]: Sold Out
        - button "Click for more information about the product" [ref=e231]:
          - img "OWASP Juice Shop \"King of the Hill\" Facemask" [ref=e233] [cursor=pointer]
          - generic [ref=e234]: OWASP Juice Shop "King of the Hill" Facemask
        - generic [ref=e236]:
          - generic [ref=e237]: 13.49¤
          - button "Add to Basket" [ref=e238]:
            - img [aria-hidden] [ref=e239]: add_shopping_cart
      - article [ref=e245]:
        - button "Click for more information about the product" [ref=e246]:
          - img "OWASP Juice Shop CTF Girlie-Shirt" [ref=e248] [cursor=pointer]
          - generic [ref=e249]: OWASP Juice Shop CTF Girlie-Shirt
        - generic [ref=e251]:
          - generic [ref=e252]: 22.49¤
          - button "Add to Basket" [ref=e253]:
            - img [aria-hidden] [ref=e254]: add_shopping_cart
      - article [ref=e260]:
        - complementary [ref=e261]: Only 3 left
        - button "Click for more information about the product" [ref=e262]:
          - img "OWASP Juice Shop Card (non-foil)" [ref=e264] [cursor=pointer]
          - generic [ref=e265]: OWASP Juice Shop Card (non-foil)
        - generic [ref=e267]:
          - generic [ref=e268]: 1000¤
          - button "Add to Basket" [ref=e269]:
            - img [aria-hidden] [ref=e270]: add_shopping_cart
    - group [ref=e274]:
      - generic [ref=e276]:
        - generic [ref=e277]:
          - generic [aria-hidden] [ref=e278]: "Items per page:"
          - combobox "Items per page:" [ref=e283] [cursor=pointer]:
            - generic [ref=e284]: "15"
        - generic [ref=e292]:
          - status [ref=e293]: 1 – 15 of 36
          - button "Previous page" [disabled] [ref=e294]
          - button "Next page" [ref=e299] [cursor=pointer]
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
     |         ^ Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-pixel-7/search.png, writing actual.
  29 |       },
  30 |     );
  31 |   }
  32 | });
  33 | 
```