import { meta } from '@shopguard/core';
import { expect, test } from '../../fixtures';

test.describe('Role-based pages', () => {
  test(
    'a guest is asked to log in instead of seeing the address book',
    meta({ story: 'US-23', tags: ['@e2e', '@security'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');

      await shop.savedAddresses.visit();

      await expect(shop.errorPage.root).toContainText('Please login to view this page.');
      await expect(shop.savedAddresses.heading).toBeHidden();
    },
  );

  test(
    'a guest sees no orders in the order history',
    meta({ story: 'US-23', tags: ['@e2e', '@security'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');

      await shop.orderHistory.open();

      await expect(shop.orderHistory.noOrders).toBeVisible();
      await expect(shop.orderHistory.orders).toHaveCount(0);
    },
  );

  for (const persona of ['guest', 'customer'] as const) {
    test(
      `a ${persona} cannot open the administration page`,
      meta({ story: ['US-23', 'US-24', 'US-29'], tags: ['@e2e', '@security'] }),
      async ({ shopAs }) => {
        const shop = await shopAs(persona);

        await shop.administration.open();

        await expect(shop.administration.accessDenied).toBeVisible();
        await expect(shop.administration.registeredUsers).toBeHidden();
      },
    );
  }

  test(
    'the admin opens the administration page',
    meta({ story: 'US-25', tags: ['@e2e', '@regression'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('admin');

      await shop.administration.open();

      await expect(shop.administration.heading).toBeVisible();
      await expect(shop.administration.registeredUsers).toBeVisible();
    },
  );
});
