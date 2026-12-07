import { knownDefect, meta } from '@shopguard/core';
import { PRODUCTS } from '../../data/factories';
import { leakedSecrets, tokenPayload } from '../../data/secrets';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

// The browser-side half of the access-control and data-exposure stories: what one customer's
// pages show and keep must belong to that customer alone. The API suite covers the endpoints.
test.describe('Privacy in the browser', () => {
  test(
    "the basket page never shows another customer's basket",
    meta({ story: 'US-26', tags: ['@e2e', '@security'] }),
    async ({ shopAs, freshCustomer, seed }) => {
      knownDefect(DEFECTS.basketRead);
      const [alice, bob] = await Promise.all([freshCustomer(), freshCustomer()]);
      await Promise.all([
        seed.basketItem(alice, PRODUCTS.appleJuice.id),
        seed.basketItem(bob, PRODUCTS.bananaJuice.id),
      ]);
      const shop = await shopAs(alice);
      await shop.search.open();
      // The app reads the basket id from session storage; a tampered client points it at Bob's basket.
      await shop.page.evaluate((bid) => window.sessionStorage.setItem('bid', bid), String(bob.basketId));

      await shop.basket.open();

      // Alice's own item first, so the check waits for the basket to load instead of passing on an empty table.
      await expect(shop.basket.item(PRODUCTS.appleJuice.name).quantity).toHaveText('1');
      await expect(shop.basket.item(PRODUCTS.bananaJuice.name).quantity).toHaveCount(0);
    },
  );

  test(
    "the address book and saved cards list only the customer's own",
    meta({ story: 'US-27', tags: ['@e2e', '@security'] }),
    async ({ shopAs, freshCustomer, seed }) => {
      const [alice, bob] = await Promise.all([freshCustomer(), freshCustomer()]);
      const [ownAddress, otherAddress, ownCard, otherCard] = await Promise.all([
        seed.address(alice),
        seed.address(bob),
        seed.card(alice),
        seed.card(bob),
      ]);
      const shop = await shopAs(alice);

      await shop.savedAddresses.open();
      await expect(shop.savedAddresses.address(ownAddress.fullName)).toBeVisible();
      await expect(shop.savedAddresses.address(otherAddress.fullName)).toHaveCount(0);
      await shop.savedCards.open();

      await expect(shop.savedCards.card(ownCard.holder)).toBeVisible();
      await expect(shop.savedCards.card(otherCard.holder)).toHaveCount(0);
    },
  );

  test(
    "the order history lists only the customer's own orders",
    meta({ story: 'US-28', tags: ['@e2e', '@security'] }),
    async ({ shopAs, freshCustomer, seed }) => {
      const [alice, bob] = await Promise.all([freshCustomer(), freshCustomer()]);
      const [own, other] = await Promise.all([seed.order(alice), seed.order(bob)]);
      const shop = await shopAs(alice);

      await shop.orderHistory.open();

      await expect(shop.orderHistory.order(own.orderId)).toBeVisible();
      await expect(shop.orderHistory.order(other.orderId)).toHaveCount(0);
    },
  );

  test(
    'the token the browser keeps after login carries no secrets',
    meta({ story: 'US-30', tags: ['@e2e', '@security'] }),
    async ({ shopAs, freshCustomer }) => {
      knownDefect(DEFECTS.tokenPasswordHash);
      const customer = await freshCustomer();
      const shop = await shopAs('guest');
      await shop.login.open();

      await shop.login.signIn(customer.account.email, customer.account.password);
      await expect(shop.page).toHaveURL(/#\/search/);
      const token = await shop.page.evaluate(() => window.localStorage.getItem('token'));

      expect(leakedSecrets(tokenPayload(token).data)).toEqual([]);
    },
  );
});
