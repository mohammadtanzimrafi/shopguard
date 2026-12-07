import { meta } from '@shopguard/core';
import { PRODUCTS } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { failEndpoint, type Failure } from '../../mocks';

const tags = { story: 'US-40', tags: ['@resilience'] } as const;

const BROKEN_CATALOGUE: { title: string; failure: Failure }[] = [
  { title: 'answers 500', failure: { kind: 'status', status: 500 } },
  { title: 'drops the connection', failure: { kind: 'abort' } },
];

test.describe('Graceful degradation', () => {
  for (const { title, failure } of BROKEN_CATALOGUE) {
    test(`the shop stays usable when the product API ${title}`, meta(tags), async ({ shopAs }) => {
      const shop = await shopAs('guest');
      await failEndpoint(shop.page, 'products', failure);
      const attempted = shop.page.waitForRequest(/\/rest\/products\/search/);

      await shop.search.visit();
      await attempted;

      await expect(shop.search.range).toHaveText('0 of 0');
      await expect(shop.search.products).toHaveCount(0);
      // Navigation still works: the visitor can reach the login page from the header.
      await (await shop.header.openAccountMenu()).login.click();
      await expect(shop.login.email).toBeVisible();
    });
  }

  test('a slow product API still renders the catalogue', meta(tags), async ({ shopAs }) => {
    const shop = await shopAs('guest');
    await failEndpoint(shop.page, 'products', { kind: 'delay', ms: 3_000 });

    await shop.search.open();

    await expect(shop.search.product(PRODUCTS.appleJuice.name).name).toBeVisible();
  });

  test('a failing login says so and keeps the visitor on the login page', meta(tags), async ({ shopAs, api }) => {
    const { account } = await api('customer');
    const shop = await shopAs('guest');
    await failEndpoint(shop.page, 'login', { kind: 'status', status: 500 });
    await shop.login.open();

    await shop.login.signIn(account.email, account.password);

    await expect(shop.login.error).not.toBeEmpty();
    await expect(shop.page).toHaveURL(/#\/login$/);
    await expect((await shop.header.openAccountMenu()).login).toBeVisible();
  });

  test('the basket page stays usable when the basket API fails', meta(tags), async ({ api, seed, shopAs }) => {
    // The basket holds an item, so an empty list proves the failure reached the page.
    await seed.basketItem(await api('customer'), PRODUCTS.appleJuice.id);
    const shop = await shopAs('customer');
    await failEndpoint(shop.page, 'basket', { kind: 'status', status: 500 });
    const attempted = shop.page.waitForRequest(/\/rest\/basket\//);

    await shop.basket.open();
    await attempted;

    await expect(shop.basket.rows).toHaveCount(0);
    await expect(shop.header.root).toBeVisible();
  });
});
