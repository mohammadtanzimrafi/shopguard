import { meta, uniqueSuffix } from '@shopguard/core';
import { PRODUCTS } from '../../data/factories';
import { expect, test } from '../../fixtures';

function firstOf<T>(items: readonly T[]): T {
  const [first] = items;
  if (first === undefined) throw new Error('Expected at least one item');
  return first;
}

test.describe('Catalogue journeys', () => {
  test(
    'searching from the header lists the matching products',
    meta({ story: 'US-06', tags: ['@e2e', '@smoke'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');
      await shop.search.open();

      await shop.header.search('banana');

      await expect(shop.page).toHaveURL(/q=banana/);
      await expect(shop.search.product(PRODUCTS.bananaJuice.name).name).toBeVisible();
      await expect(shop.search.products.filter({ hasNotText: /banana/i })).toHaveCount(0);
    },
  );

  test(
    'a search without matches says so',
    meta({ story: 'US-06', tags: ['@e2e', '@regression'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');

      await shop.search.searchFor(`no-such-product-${uniqueSuffix()}`);

      await expect(shop.search.noResults).toBeVisible();
      await expect(shop.search.products).toHaveCount(0);
    },
  );

  test(
    'product details show the name, description and price',
    meta({ story: 'US-07', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, api }) => {
      const { data: product } = await (await api('guest')).products.get(PRODUCTS.appleJuice.id);
      const shop = await shopAs('guest');
      await shop.search.open();

      const dialog = await shop.search.product(product.name).openDetails();

      await expect(dialog.title).toHaveText(product.name);
      await expect(dialog.root).toContainText(product.description);
      await expect(dialog.price).toHaveText(`${product.price.toFixed(2)}¤`);
    },
  );

  test(
    'product reviews can be read in the details',
    meta({ story: 'US-08', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, api }) => {
      const { data: reviews } = await (await api('guest')).products.reviews(PRODUCTS.appleJuice.id);
      const { message, author } = firstOf(reviews);
      const shop = await shopAs('guest');
      await shop.search.open();
      const dialog = await shop.search.product(PRODUCTS.appleJuice.name).openDetails();

      await dialog.showReviews();

      await expect(dialog.reviewsToggle).toHaveText(new RegExp(`^Reviews\\s*\\(${reviews.length}\\)$`));
      await expect(dialog.review(message)).toContainText(author);
    },
  );

  test(
    'a customer writes a review that is shown under their e-mail',
    meta({ story: 'US-09', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, api }) => {
      const customer = await api('customer');
      const shop = await shopAs('customer');
      const message = `Fresh and fruity ${uniqueSuffix()}`;
      await shop.search.open();
      const dialog = await shop.search.product(PRODUCTS.bananaJuice.name).openDetails();
      await dialog.showReviews();

      await dialog.writeReview(message);

      await expect(dialog.review(message)).toContainText(customer.account.email);
    },
  );
});
