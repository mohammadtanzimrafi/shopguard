import { meta } from '@shopguard/core';
import { PRODUCTS } from '../../data/factories';
import { expect, test } from '../../fixtures';
import juiceShop from '../../target';

/** Labels checked per language code: the menu entry and the catalogue heading (shown on every screen size). */
const LABELS: Record<string, { menuName: string; allProducts: string }> = {
  en: { menuName: 'English', allProducts: 'All Products' },
  de_DE: { menuName: 'Deutsch', allProducts: 'Alle Produkte' },
};

/** Every language the manifest declares gets the journey, so the manifest is the one list to keep current. */
const LANGUAGES = juiceShop.capabilities.languages.map((code) => {
  const labels = LABELS[code];
  if (!labels) throw new Error(`target.ts declares language "${code}" but i18n.spec.ts has no labels for it`);
  return labels;
});

test.describe('Languages', () => {
  for (const language of LANGUAGES) {
    test(
      `the catalogue switches to ${language.menuName} and keeps its prices`,
      meta({ story: ['US-31', 'US-32'], tags: ['@e2e', '@i18n'] }),
      async ({ shopAs }) => {
        const shop = await shopAs('guest');
        await shop.search.open();

        await shop.header.switchLanguage(language.menuName);

        await expect(shop.search.main.getByText(language.allProducts, { exact: true })).toBeVisible();
        await expect(shop.search.product(PRODUCTS.appleJuice.name).price).toHaveText(
          `${PRODUCTS.appleJuice.price.toFixed(2)}¤`,
        );
      },
    );
  }
});
