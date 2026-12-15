# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: suites/generic/visual/visual.spec.ts >> OWASP Juice Shop: visual layout >> register matches its baseline
- Location: suites/generic/visual/visual.spec.ts:18:5

# Error details

```
Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-pixel-7/register.png, writing actual.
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
  - generic [ref=e43]:
    - heading "User Registration" [level=1] [ref=e44]
    - generic [ref=e45]:
      - generic [ref=e48]:
        - generic [ref=e49]:
          - text: Email
          - generic [aria-hidden] [ref=e50]: "*"
        - textbox "Email address field" [ref=e52]
      - generic [ref=e54]:
        - generic [ref=e56]:
          - generic [ref=e57]:
            - text: Password
            - generic [aria-hidden] [ref=e58]: "*"
          - textbox "Field for the password" [ref=e60]
        - generic [ref=e62]:
          - generic [ref=e63]:
            - img [aria-hidden] [ref=e64]: exclamation-circle
            - emphasis [ref=e66]: Password must be 5-40 characters long.
          - generic [ref=e68]: 0/20
      - generic [ref=e69]:
        - generic [ref=e71]:
          - generic [ref=e72]:
            - text: Repeat Password
            - generic [aria-hidden] [ref=e73]: "*"
          - textbox "Field to confirm the password" [ref=e75]
        - generic [ref=e76]: 0/40
      - generic [ref=e81]:
        - switch "Show password advice" [ref=e82] [cursor=pointer]
        - generic [ref=e93] [cursor=pointer]: Show password advice
      - generic [ref=e94]:
        - generic [ref=e95]:
          - generic [ref=e97] [cursor=pointer]:
            - generic [ref=e98]:
              - text: Security Question
              - generic [aria-hidden] [ref=e99]: "*"
            - combobox "Selection list for the security question" [ref=e101]
          - generic [ref=e111]:
            - img [aria-hidden] [ref=e112]: exclamation-circle
            - emphasis [ref=e114]: This cannot be changed later!
        - generic [ref=e118]:
          - generic [ref=e119]:
            - text: Answer
            - generic [aria-hidden] [ref=e120]: "*"
          - textbox "Field for the answer to the security question" [ref=e122]:
            - /placeholder: Answer to your security question
      - button "Button to complete the registration" [disabled]:
        - img [aria-hidden]: person_add
        - generic: Register
      - link "Already a customer?" [ref=e125] [cursor=pointer]:
        - /url: "#/login"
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
     |         ^ Error: A snapshot doesn't exist at /work/suites/generic/visual/baselines/juice-shop/visual-pixel-7/register.png, writing actual.
  29 |       },
  30 |     );
  31 |   }
  32 | });
  33 | 
```