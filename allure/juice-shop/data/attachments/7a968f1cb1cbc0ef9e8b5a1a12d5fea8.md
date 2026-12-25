# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: suites/generic/visual/visual.spec.ts >> OWASP Juice Shop: visual layout >> contact matches its baseline
- Location: suites/generic/visual/visual.spec.ts:18:5

# Error details

```
Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-chromium/contact.png, writing actual.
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
  - generic [ref=e51]:
    - heading "Customer Feedback" [level=1] [ref=e52]
    - generic [ref=e53]:
      - generic [ref=e54]:
        - generic:
          - generic:
            - generic: Author
            - textbox "Field with the name of the author" [disabled] [ref=e56]: anonymous
      - generic [ref=e58]:
        - generic [ref=e60]:
          - generic [ref=e61]:
            - text: Comment
            - generic [aria-hidden] [ref=e62]: "*"
          - textbox "Field for entering the comment or the feedback" [ref=e64]:
            - /placeholder: What did you like or dislike?
        - generic [ref=e66]:
          - generic [ref=e67]:
            - img [aria-hidden] [ref=e68]: exclamation-circle
            - emphasis [ref=e70]: Max. 160 characters
          - generic [ref=e72]: 0/160
      - generic [ref=e73]:
        - generic [ref=e74]: Rating
        - generic "Slider for selecting the star rating" [ref=e75] [cursor=pointer]:
          - slider [ref=e76]: "1"
          - generic: 1★
      - generic [ref=e77]:
        - text: "CAPTCHA: What is"
        - code [ref=e78]: 7+1+5
        - text: "?"
      - generic [ref=e81]:
        - generic [ref=e82]:
          - text: Result
          - generic [aria-hidden] [ref=e83]: "*"
        - textbox "Field for the result of the CAPTCHA code" [ref=e85]:
          - /placeholder: Please enter the result of the CAPTCHA.
      - button "Button to send the review" [disabled]:
        - img [aria-hidden]: send
        - generic: Submit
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
     |         ^ Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-chromium/contact.png, writing actual.
  29 |       },
  30 |     );
  31 |   }
  32 | });
  33 | 
```