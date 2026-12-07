import type { Locator } from '@playwright/test';
import { meta, tabTo } from '@shopguard/core';
import { expect, test } from '../../fixtures';

/** Moves focus to a control with Tab only, then presses a key on it. */
async function activate(control: Locator, key: 'Enter' | 'Space' = 'Enter'): Promise<void> {
  await tabTo(control);
  await control.page().keyboard.press(key);
}

// Every step uses Tab, Space and Enter only: no clicks, no fill().
test.describe('Keyboard-only journeys', () => {
  test(
    'a customer logs in with the keyboard alone',
    meta({ story: ['US-35', 'US-02'], tags: ['@a11y', '@regression'] }),
    async ({ shopAs, api }) => {
      const { account } = await api('customer');
      const shop = await shopAs('guest');
      await shop.login.open();

      await tabTo(shop.login.email);
      await shop.page.keyboard.type(account.email);
      await tabTo(shop.login.password);
      await shop.page.keyboard.type(account.password);
      await activate(shop.login.submitButton);

      await expect(shop.page).toHaveURL(/#\/search/);
      await expect((await shop.header.openAccountMenu()).profile).toContainText(account.email);
    },
  );

  test(
    'a customer checks out with the keyboard alone',
    meta({ story: ['US-35', 'US-20'], tags: ['@a11y', '@regression'] }),
    async ({ shopAs, freshCustomer, seed }) => {
      const customer = await freshCustomer();
      const [product, address, card] = await Promise.all([
        seed.product(customer),
        seed.address(customer),
        seed.card(customer),
      ]);
      // Checkout consumes the basket item, so it gets no cleanup entry.
      await customer.basket.addItem({ basketId: customer.basketId, productId: product.id, quantity: 1 });
      const shop = await shopAs(customer);
      await shop.basket.open();

      await activate(shop.basket.checkoutButton);
      await activate(shop.addressSelect.address(address.fullName).getByRole('radio'), 'Space');
      await activate(shop.addressSelect.continueButton);
      await activate(shop.delivery.method('Standard Delivery').getByRole('radio'), 'Space');
      await activate(shop.delivery.continueButton);
      await activate(shop.payment.card(card.holder).getByRole('radio'), 'Space');
      await activate(shop.payment.continueButton);
      await activate(shop.orderSummary.placeOrderButton);

      await expect(shop.orderCompletion.heading).toBeVisible();
      await expect(shop.orderCompletion.line(product.name)).toBeVisible();
    },
  );
});
