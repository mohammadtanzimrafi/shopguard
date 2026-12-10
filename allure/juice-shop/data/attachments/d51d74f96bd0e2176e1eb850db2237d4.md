# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: suites/generic/visual/visual.spec.ts >> OWASP Juice Shop: visual layout >> search matches its baseline
- Location: suites/generic/visual/visual.spec.ts:18:5

# Error details

```
Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-chromium/search.png, writing actual.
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
    - generic [ref=e50]: Search Results - juice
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
          - img "Banana Juice (1000ml)" [ref=e73] [cursor=pointer]
          - generic [ref=e74]: Banana Juice (1000ml)
        - generic [ref=e76]:
          - generic [ref=e77]: 1.99¤
          - button "Add to Basket" [ref=e78]:
            - img [aria-hidden] [ref=e79]: add_shopping_cart
      - article [ref=e85]:
        - button "Click for more information about the product" [ref=e86]:
          - img "Berry Juice (1000ml)" [ref=e88] [cursor=pointer]
          - generic [ref=e89]: Berry Juice (1000ml)
        - generic [ref=e91]:
          - generic [ref=e92]: 3.49¤
          - button "Add to Basket" [ref=e93]:
            - img [aria-hidden] [ref=e94]: add_shopping_cart
      - article [ref=e100]:
        - complementary [ref=e101]: Only 1 left
        - button "Click for more information about the product" [ref=e102]:
          - img "Best Juice Shop Salesman Artwork" [ref=e104] [cursor=pointer]
          - generic [ref=e105]: Best Juice Shop Salesman Artwork
        - generic [ref=e107]:
          - generic [ref=e108]: 5000¤
          - button "Add to Basket" [ref=e109]:
            - img [aria-hidden] [ref=e110]: add_shopping_cart
      - article [ref=e116]:
        - button "Click for more information about the product" [ref=e117]:
          - img "Carrot Juice (1000ml)" [ref=e119] [cursor=pointer]
          - generic [ref=e120]: Carrot Juice (1000ml)
        - generic [ref=e122]:
          - generic [ref=e123]: 2.99¤
          - button "Add to Basket" [ref=e124]:
            - img [aria-hidden] [ref=e125]: add_shopping_cart
      - article [ref=e131]:
        - button "Click for more information about the product" [ref=e132]:
          - img "Dragonfruit Juice (500ml)" [ref=e134] [cursor=pointer]
          - generic [ref=e135]: Dragonfruit Juice (500ml)
        - generic [ref=e137]:
          - generic [ref=e138]: 3.99¤
          - button "Add to Basket" [ref=e139]:
            - img [aria-hidden] [ref=e140]: add_shopping_cart
      - article [ref=e146]:
        - button "Click for more information about the product" [ref=e147]:
          - img "Eggfruit Juice (500ml)" [ref=e149] [cursor=pointer]
          - generic [ref=e150]: Eggfruit Juice (500ml)
        - generic [ref=e152]:
          - generic [ref=e153]: 8.99¤
          - button "Add to Basket" [ref=e154]:
            - img [aria-hidden] [ref=e155]: add_shopping_cart
      - article [ref=e161]:
        - button "Click for more information about the product" [ref=e162]:
          - img "Fruit Press" [ref=e164] [cursor=pointer]
          - generic [ref=e165]: Fruit Press
        - generic [ref=e167]:
          - generic [ref=e168]: 89.99¤
          - button "Add to Basket" [ref=e169]:
            - img [aria-hidden] [ref=e170]: add_shopping_cart
      - article [ref=e176]:
        - button "Click for more information about the product" [ref=e177]:
          - img "Grape Juice (1000ml)" [ref=e179] [cursor=pointer]
          - generic [ref=e180]: Grape Juice (1000ml)
        - generic [ref=e182]:
          - generic [ref=e183]: 2.99¤
          - button "Add to Basket" [ref=e184]:
            - img [aria-hidden] [ref=e185]: add_shopping_cart
      - article [ref=e191]:
        - complementary [ref=e192]: Only 1 left
        - button "Click for more information about the product" [ref=e193]:
          - img "Juice Shop \"Permafrost\" 2020 Edition" [ref=e195] [cursor=pointer]
          - generic [ref=e196]: Juice Shop "Permafrost" 2020 Edition
        - generic [ref=e198]:
          - generic [ref=e199]: 9999.99¤
          - button "Add to Basket" [ref=e200]:
            - img [aria-hidden] [ref=e201]: add_shopping_cart
      - article [ref=e207]:
        - button "Click for more information about the product" [ref=e208]:
          - img "Lemon Juice (500ml)" [ref=e210] [cursor=pointer]
          - generic [ref=e211]: Lemon Juice (500ml)
        - generic [ref=e213]:
          - generic [ref=e214]: 2.99¤
          - button "Add to Basket" [ref=e215]:
            - img [aria-hidden] [ref=e216]: add_shopping_cart
      - article [ref=e222]:
        - button "Click for more information about the product" [ref=e223]:
          - img "Melon Juice (1000ml)" [ref=e225] [cursor=pointer]
          - generic [ref=e226]: Melon Juice (1000ml)
        - generic [ref=e228]:
          - generic [ref=e229]: 2.49¤
          - button "Add to Basket" [ref=e230]:
            - img [aria-hidden] [ref=e231]: add_shopping_cart
      - article [ref=e237]:
        - complementary [ref=e238]: Sold Out
        - button "Click for more information about the product" [ref=e239]:
          - img "OWASP Juice Shop \"King of the Hill\" Facemask" [ref=e241] [cursor=pointer]
          - generic [ref=e242]: OWASP Juice Shop "King of the Hill" Facemask
        - generic [ref=e244]:
          - generic [ref=e245]: 13.49¤
          - button "Add to Basket" [ref=e246]:
            - img [aria-hidden] [ref=e247]: add_shopping_cart
      - article [ref=e253]:
        - button "Click for more information about the product" [ref=e254]:
          - img "OWASP Juice Shop CTF Girlie-Shirt" [ref=e256] [cursor=pointer]
          - generic [ref=e257]: OWASP Juice Shop CTF Girlie-Shirt
        - generic [ref=e259]:
          - generic [ref=e260]: 22.49¤
          - button "Add to Basket" [ref=e261]:
            - img [aria-hidden] [ref=e262]: add_shopping_cart
      - article [ref=e268]:
        - complementary [ref=e269]: Only 3 left
        - button "Click for more information about the product" [ref=e270]:
          - img "OWASP Juice Shop Card (non-foil)" [ref=e272] [cursor=pointer]
          - generic [ref=e273]: OWASP Juice Shop Card (non-foil)
        - generic [ref=e275]:
          - generic [ref=e276]: 1000¤
          - button "Add to Basket" [ref=e277]:
            - img [aria-hidden] [ref=e278]: add_shopping_cart
    - group [ref=e282]:
      - generic [ref=e284]:
        - generic [ref=e285]:
          - generic [aria-hidden] [ref=e286]: "Items per page:"
          - combobox "Items per page:" [ref=e291] [cursor=pointer]:
            - generic [ref=e292]: "15"
        - generic [ref=e300]:
          - status [ref=e301]: 1 – 15 of 36
          - button "Previous page" [disabled] [ref=e302]
          - button "Next page" [ref=e307] [cursor=pointer]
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
     |         ^ Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-chromium/search.png, writing actual.
  29 |       },
  30 |     );
  31 |   }
  32 | });
  33 | 
```