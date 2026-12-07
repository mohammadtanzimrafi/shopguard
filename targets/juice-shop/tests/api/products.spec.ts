import { expectApiError, knownDefect, meta, uniqueSuffix } from '@shopguard/core';
import { PRODUCTS } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

test.describe('Catalogue API', () => {
  test(
    'search matches product names regardless of case',
    meta({ story: 'US-06', tags: ['@api', '@smoke'] }),
    async ({ api }) => {
      const guest = await api('guest');

      const { data: products } = await guest.products.search('APPLE');

      expect(products.map((product) => product.name)).toContain(PRODUCTS.appleJuice.name);
      for (const product of products) expect(`${product.name} ${product.description}`.toLowerCase()).toContain('apple');
    },
  );

  test(
    'a search without matches returns an empty list',
    meta({ story: 'US-06', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      const guest = await api('guest');

      const { data: products } = await guest.products.search(`no-such-product-${uniqueSuffix()}`);

      expect(products).toEqual([]);
    },
  );

  test('a product can be read by its id', meta({ story: 'US-07', tags: ['@api', '@regression'] }), async ({ api }) => {
    const guest = await api('guest');

    const { data: product } = await guest.products.get(PRODUCTS.appleJuice.id);

    expect(product).toMatchObject({ name: PRODUCTS.appleJuice.name, price: PRODUCTS.appleJuice.price });
  });

  test(
    'an unknown product id is not found',
    meta({ story: 'US-07', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      const guest = await api('guest');

      await expectApiError(guest.products.get(999_999), 404);
    },
  );

  test(
    'the reviews of a product can be read',
    meta({ story: 'US-08', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      const guest = await api('guest');

      const { data: reviews } = await guest.products.reviews(PRODUCTS.appleJuice.id);

      expect(reviews.length).toBeGreaterThan(0);
      for (const review of reviews) expect(review.product).toBe(PRODUCTS.appleJuice.id);
    },
  );

  test(
    'a customer review is published under their e-mail',
    meta({ story: 'US-09', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      const customer = await api('customer');
      const message = `ShopGuard review ${uniqueSuffix()}`;

      await customer.products.addReview(PRODUCTS.bananaJuice.id, { message, author: customer.account.email });

      const { data: reviews } = await customer.products.reviews(PRODUCTS.bananaJuice.id);
      expect(reviews).toContainEqual(expect.objectContaining({ message, author: customer.account.email }));
    },
  );

  test('guests cannot post reviews', meta({ story: 'US-09', tags: ['@api', '@security'] }), async ({ api }) => {
    knownDefect(DEFECTS.guestReview);
    const guest = await api('guest');

    await expectApiError(
      guest.products.addReview(PRODUCTS.bananaJuice.id, { message: `guest ${uniqueSuffix()}`, author: 'anonymous' }),
      401,
    );
  });

  test(
    'a review is attributed to the signed-in customer, whatever author it claims',
    meta({ story: 'US-09', tags: ['@api', '@security'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.guestReview);
      const customer = await api('customer');
      const message = `ShopGuard forged ${uniqueSuffix()}`;

      await customer.products.addReview(PRODUCTS.bananaJuice.id, { message, author: 'someone-else@shopguard.test' });

      const { data: reviews } = await customer.products.reviews(PRODUCTS.bananaJuice.id);
      expect(reviews.find((review) => review.message === message)?.author).toBe(customer.account.email);
    },
  );
});
