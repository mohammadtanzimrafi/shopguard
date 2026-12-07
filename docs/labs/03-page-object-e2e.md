# Lab 03 — Write a page object and an e2e journey

**Goal:** model a page as a page object (locators and actions, no assertions) and write a journey whose data is
arranged through the API. **Time:** 90 minutes. **Points:** 25. **Story:** US-22 (track an order).

You will build your own version of order tracking, then compare it with the one in the repository.

## 1. Explore the page

Place an order through the UI once (log in as a throwaway customer, add a product, check out), then open order
history and click the tracking icon. Note the URL pattern and what the tracking page shows.

Generate candidate locators:

```bash
npx playwright codegen http://localhost:3000/#/order-history
```

Prefer, in this order: `getByRole` with a name, `getByLabel`, `getByText`, `getByTestId`. Avoid CSS that depends on
Angular Material's internal classes: it changes between versions (see FT-002 in [flaky-tests.md](../flaky-tests.md)).

## 2. Write the page object

Create `targets/juice-shop/pages/lab-track.ts`:

```ts
import { BasePage } from '@shopguard/core';

export class LabTrackPage extends BasePage {
  readonly path = '/#/track-result'; // check the real path and its query parameter
  // readonly heading = this.page.getByRole(…);
  // readonly products = …;

  async openFor(orderId: string): Promise<this> {
    // navigate with the order id, then wait for a user-visible ready state
    return this;
  }
}
```

Rules (lint enforces the first two for files under `pages/` and `components/`):

- no `expect` in a page object;
- no `waitForTimeout`, no `force: true`, no element handles;
- the page object exposes locators and actions; the test asserts.

## 3. Arrange the order through the API

Placing an order through the UI takes five pages. The journey under test is tracking, so create the order by API.
Read `seed.order()` in `targets/juice-shop/fixtures.ts`: it adds an address, a card and a product, then checks out
with standard delivery, all through the typed clients.

```ts
const customer = await freshCustomer(); // an account only this test uses
const { orderId, product } = await seed.order(customer);
const shop = await shopAs(customer); // a browser signed in as that account
```

## 4. Write the journey

Create `targets/juice-shop/tests/e2e/lab-track.spec.ts` with:

1. "a customer can track an order from the confirmation id" (`@e2e @regression`, US-22): the tracking page shows the
   order id and the ordered product.
2. "an unknown order id shows no products" (`@e2e @regression`, US-22): decide what the correct behaviour is, check
   what the app does (see `docs/api-notes.md`, track-order row), and assert the correct behaviour.

## 5. Prove it, then compare

```bash
npx playwright test targets/juice-shop/tests/e2e/lab-track.spec.ts --project=chromium --repeat-each=10 --workers=4
npx playwright test targets/juice-shop/tests/e2e/lab-track.spec.ts --project=firefox --project=webkit --project=pixel-7
```

Compare your work with `targets/juice-shop/pages/orders.ts` (`TrackResultPage`) and
`targets/juice-shop/tests/e2e/orders.spec.ts`. Write three differences and which version you prefer, and why.

## Done when

- [ ] `LabTrackPage` has no assertions and only user-facing locators (6 points).
- [ ] The order is arranged through the API; the browser is used only for tracking (5 points).
- [ ] Both tests pass 10 times in a row with 4 workers on Chromium (6 points).
- [ ] Both pass on Firefox, WebKit and Pixel 7 (4 points).
- [ ] The comparison notes (4 points).
