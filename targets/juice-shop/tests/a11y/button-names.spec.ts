import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { knownDefect, meta } from '@shopguard/core';
import { PRODUCTS } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

/** Selectors of the buttons inside a region that axe reports as having no accessible name. */
async function unnamedButtons(page: Page, region: string): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).include(region).withRules(['button-name']).analyze();
  return violations.flatMap((violation) => violation.nodes.map((node) => node.target.join(' ')));
}

// The generic a11y scan visits pages without data, so these icon buttons only appear here.
test.describe('Icon buttons have accessible names', () => {
  test(
    'in the basket',
    meta({ story: 'US-34', tags: ['@a11y', '@regression'] }),
    async ({ shopAs, freshCustomer, seed }) => {
      knownDefect(DEFECTS.iconButtonNames);
      const customer = await freshCustomer();
      await seed.basketItem(customer, PRODUCTS.bananaJuice.id);
      const shop = await shopAs(customer);
      await shop.basket.open();
      await expect(shop.basket.rows).toHaveCount(1);

      expect(await unnamedButtons(shop.page, 'app-purchase-basket')).toEqual([]);
    },
  );

  test(
    'in the address book',
    meta({ story: 'US-34', tags: ['@a11y', '@regression'] }),
    async ({ shopAs, freshCustomer, seed }) => {
      knownDefect(DEFECTS.iconButtonNames);
      const customer = await freshCustomer();
      const address = await seed.address(customer);
      const shop = await shopAs(customer);
      await shop.savedAddresses.open();
      await expect(shop.savedAddresses.address(address.fullName)).toBeVisible();

      expect(await unnamedButtons(shop.page, 'app-saved-address')).toEqual([]);
    },
  );
});
