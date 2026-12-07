import { expectApiError, knownDefect, meta } from '@shopguard/core';
import type { JuiceShopApi } from '../../api';
import { PRODUCTS } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

/** Quantity of a product in the customer's basket, or undefined when it is not there. */
async function quantityInBasket(customer: JuiceShopApi, productId: number): Promise<number | undefined> {
  const { data: basket } = await customer.basket.get(customer.basketId);
  return basket.Products.find((product) => product.id === productId)?.BasketItem.quantity;
}

test.describe('Basket API', () => {
  test(
    'an added product is in the basket with its quantity',
    meta({ story: 'US-10', tags: ['@api', '@smoke'] }),
    async ({ api, seed }) => {
      const customer = await api('customer');

      await seed.basketItem(customer, PRODUCTS.bananaJuice.id, 2);

      expect(await quantityInBasket(customer, PRODUCTS.bananaJuice.id)).toBe(2);
    },
  );

  test(
    "an item's quantity can be changed",
    meta({ story: 'US-11', tags: ['@api', '@regression'] }),
    async ({ api, seed }) => {
      const customer = await api('customer');
      const item = await seed.basketItem(customer, PRODUCTS.bananaJuice.id);

      await customer.basket.updateItem(item.id, 3);

      expect(await quantityInBasket(customer, PRODUCTS.bananaJuice.id)).toBe(3);
    },
  );

  test('an item can be removed', meta({ story: 'US-12', tags: ['@api', '@regression'] }), async ({ freshCustomer }) => {
    const customer = await freshCustomer();
    const { data: item } = await customer.basket.addItem({
      basketId: customer.basketId,
      productId: PRODUCTS.bananaJuice.id,
      quantity: 1,
    });

    await customer.basket.removeItem(item.id);

    expect(await quantityInBasket(customer, PRODUCTS.bananaJuice.id)).toBeUndefined();
  });

  // A guest's basket lives in the browser until login (see the e2e test); the server's part is keeping
  // the customer's basket, with its items, across sign-ins.
  test(
    'signing in again returns the same basket with its items',
    meta({ story: 'US-13', tags: ['@api', '@regression'] }),
    async ({ api, seed }) => {
      const customer = await api('customer');
      await seed.basketItem(customer, PRODUCTS.bananaJuice.id, 2);
      const guest = await api('guest');

      const { authentication } = await guest.auth.login(customer.account.email, customer.account.password);

      expect(authentication.bid).toBe(customer.basketId);
      expect(await quantityInBasket(customer, PRODUCTS.bananaJuice.id)).toBe(2);
    },
  );

  test.describe('quantity rules', () => {
    test(
      'a quantity above the per-customer limit is refused',
      meta({ story: 'US-14', tags: ['@api', '@regression'] }),
      async ({ api, seed }) => {
        const customer = await api('customer');
        const item = await seed.basketItem(customer, PRODUCTS.appleJuice.id);

        const error = await expectApiError(
          customer.basket.updateItem(item.id, PRODUCTS.appleJuice.limitPerUser + 1),
          400,
        );

        expect(JSON.stringify(error.body)).toContain(`only up to ${PRODUCTS.appleJuice.limitPerUser} items`);
        expect(await quantityInBasket(customer, PRODUCTS.appleJuice.id)).toBe(1);
      },
    );

    test(
      'the per-customer limit itself is accepted',
      meta({ story: 'US-14', tags: ['@api', '@regression'] }),
      async ({ api, seed }) => {
        const customer = await api('customer');
        const item = await seed.basketItem(customer, PRODUCTS.appleJuice.id);

        await customer.basket.updateItem(item.id, PRODUCTS.appleJuice.limitPerUser);

        expect(await quantityInBasket(customer, PRODUCTS.appleJuice.id)).toBe(PRODUCTS.appleJuice.limitPerUser);
      },
    );

    test(
      'a quantity above the stock is refused',
      meta({ story: 'US-14', tags: ['@api', '@regression'] }),
      async ({ api, seed }) => {
        const customer = await api('customer');
        const item = await seed.basketItem(customer, PRODUCTS.bananaJuice.id);

        const error = await expectApiError(customer.basket.updateItem(item.id, 100_000), 400);

        expect(JSON.stringify(error.body)).toContain('out of stock');
      },
    );

    for (const quantity of [0, -1]) {
      test(
        `a quantity of ${quantity} is refused`,
        meta({ story: 'US-14', tags: ['@api', '@regression'] }),
        async ({ api, seed }) => {
          knownDefect(DEFECTS.quantityRules);
          const customer = await api('customer');
          const item = await seed.basketItem(customer, PRODUCTS.bananaJuice.id);

          await expectApiError(customer.basket.updateItem(item.id, quantity), 400);
        },
      );
    }

    test(
      'adding a product that is already in the basket is a client error',
      meta({ story: 'US-14', tags: ['@api', '@regression'] }),
      async ({ api, seed }) => {
        knownDefect(DEFECTS.duplicateItem500);
        const customer = await api('customer');
        await seed.basketItem(customer, PRODUCTS.bananaJuice.id);

        await expectApiError(
          customer.basket.addItem({ basketId: customer.basketId, productId: PRODUCTS.bananaJuice.id, quantity: 1 }),
          [400, 409],
        );
      },
    );
  });
});
