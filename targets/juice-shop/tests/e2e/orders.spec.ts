import { knownDefect, meta } from '@shopguard/core';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

test.describe('After-purchase journeys', () => {
  test(
    'the order history shows a placed order with its products',
    meta({ story: 'US-21', tags: ['@e2e', '@regression'] }),
    async ({ freshCustomer, seed, shopAs }) => {
      const customer = await freshCustomer();
      const { orderId, product } = await seed.order(customer);
      const shop = await shopAs(customer);

      await shop.orderHistory.open();

      await expect(shop.orderHistory.order(orderId)).toContainText(product.name);
    },
  );

  test(
    'an order can be tracked from the order history',
    meta({ story: 'US-22', tags: ['@e2e', '@regression'] }),
    async ({ freshCustomer, seed, shopAs, isMobile }) => {
      // On phone-sized screens a neighbouring icon covers the tracking button.
      knownDefect(DEFECTS.mobileTrackOrder, isMobile);
      const customer = await freshCustomer();
      const { orderId, product } = await seed.order(customer);
      const shop = await shopAs(customer);
      await shop.orderHistory.open();

      await shop.orderHistory.track(orderId);

      await expect(shop.trackResult.orderId).toHaveText(orderId);
      await expect(shop.trackResult.product(product.name)).toBeVisible();
    },
  );
});
