import { meta } from '@shopguard/core';
import { expect, test } from '../../fixtures';
import { mockBasket, mockProducts, productFixture, productFixtures } from '../../mocks';

// Component tests drive one piece of the UI against mocked API answers, so edge cases
// (exact counts, empty lists, large baskets) need no data in the shop.
test.describe('Product grid', () => {
  test(
    'renders one tile per product with name and price',
    meta({ story: 'US-06', tags: ['@component', '@regression'] }),
    async ({ shopAs }) => {
      const products = productFixtures(3);
      const shop = await shopAs('guest');
      await mockProducts(shop.page, products);

      await shop.search.open();

      await expect(shop.search.products).toHaveCount(3);
      await expect(shop.search.range).toHaveText('1 – 3 of 3');
      for (const product of products) {
        const tile = shop.search.product(product.name);
        await expect(tile.price).toHaveText(`${product.price.toFixed(2)}¤`);
      }
    },
  );

  test(
    'pages through a long catalogue',
    meta({ story: 'US-06', tags: ['@component', '@regression'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');
      await mockProducts(shop.page, productFixtures(40));

      await shop.search.open();

      // The page size depends on the viewport; the range names it, and exactly that many tiles show.
      await expect(shop.search.range).toHaveText(/1 – \d+ of 40/);
      const pageSize = Number(/(\d+) of 40/.exec(await shop.search.range.innerText())?.[1]);
      expect(pageSize).toBeLessThan(40);
      await expect(shop.search.products).toHaveCount(pageSize);
    },
  );

  test(
    'shows an empty grid when the catalogue has no products',
    meta({ story: 'US-06', tags: ['@component', '@regression'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');
      await mockProducts(shop.page, []);
      const loaded = shop.page.waitForResponse(/\/rest\/products\/search/);

      await shop.search.visit();
      await loaded;

      await expect(shop.search.range).toHaveText('0 of 0');
      await expect(shop.search.products).toHaveCount(0);
    },
  );

  test(
    'a search over an empty catalogue says nothing was found',
    meta({ story: 'US-06', tags: ['@component', '@regression'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');
      await mockProducts(shop.page, []);

      await shop.search.searchFor('juice');

      await expect(shop.search.noResults).toBeVisible();
      await expect(shop.search.products).toHaveCount(0);
    },
  );
});

test.describe('Basket badge', () => {
  test(
    'shows the total quantity across basket lines',
    meta({ story: 'US-10', tags: ['@component', '@regression'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('customer');
      await mockBasket(shop.page, [
        { product: productFixture(1), quantity: 2 },
        { product: productFixture(2), quantity: 5 },
      ]);

      await shop.search.open();

      await expect(shop.header.basketCount).toHaveText('7');
    },
  );
});
