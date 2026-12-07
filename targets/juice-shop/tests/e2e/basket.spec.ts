import { meta } from '@shopguard/core';
import { PRODUCTS } from '../../data/factories';
import { expect, test } from '../../fixtures';

const price = (amount: number) => `${amount.toFixed(2)}¤`;
const banana = PRODUCTS.bananaJuice;

// Every journey gets its own customer: the basket is shared state, and the UI adds items without cleanup.
test.describe('Basket journeys', () => {
  test(
    'adding products updates the basket count',
    meta({ story: 'US-10', tags: ['@e2e', '@smoke'] }),
    async ({ shopAs, freshCustomer }) => {
      const shop = await shopAs(await freshCustomer());
      await shop.search.open();
      const tile = shop.search.product(banana.name);

      await tile.addToBasket();
      await expect(shop.notifications.latest).toContainText(`Placed ${banana.name} into basket.`);
      await expect(shop.header.basketCount).toHaveText('1');
      await tile.addToBasket();

      await expect(shop.header.basketCount).toHaveText('2');
    },
  );

  test(
    'changing the quantity in the basket updates the total',
    meta({ story: 'US-11', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, freshCustomer, seed }) => {
      const customer = await freshCustomer();
      await seed.basketItem(customer, banana.id);
      const shop = await shopAs(customer);
      await shop.basket.open();
      const row = shop.basket.item(banana.name);

      await row.increase();
      await expect(row.quantity).toHaveText('2');
      await expect(shop.basket.total).toHaveText(`Total Price: ${price(banana.price * 2)}`);
      await row.decrease();

      await expect(row.quantity).toHaveText('1');
      await expect(shop.basket.total).toHaveText(`Total Price: ${price(banana.price)}`);
    },
  );

  test(
    'removing the only item empties the basket',
    meta({ story: 'US-12', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, freshCustomer }) => {
      const customer = await freshCustomer();
      await customer.basket.addItem({ basketId: customer.basketId, productId: banana.id, quantity: 1 });
      const shop = await shopAs(customer);
      await shop.basket.open();

      await shop.basket.item(banana.name).remove();

      await expect(shop.basket.rows).toHaveCount(0);
      await expect(shop.header.basketCount).toHaveText('0');
    },
  );

  test(
    'the basket refuses more than the per-customer limit',
    meta({ story: 'US-14', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, freshCustomer, seed }) => {
      const apple = PRODUCTS.appleJuice;
      const customer = await freshCustomer();
      await seed.basketItem(customer, apple.id, apple.limitPerUser);
      const shop = await shopAs(customer);
      await shop.basket.open();
      const row = shop.basket.item(apple.name);

      await row.increase();

      await expect(shop.notifications.latest).toContainText(
        `You can order only up to ${apple.limitPerUser} items of this product.`,
      );
      await expect(row.quantity).toHaveText(String(apple.limitPerUser));
    },
  );

  test(
    'a guest basket is kept after logging in',
    meta({ story: 'US-13', tags: ['@e2e', '@smoke'] }),
    async ({ shopAs, freshCustomer }) => {
      const customer = await freshCustomer();
      const shop = await shopAs('guest');
      await shop.search.open();
      await shop.search.product(banana.name).addToBasket();
      await expect(shop.header.basketCount).toHaveText('1');

      await shop.login.open();
      await shop.login.signIn(customer.account.email, customer.account.password);
      await expect(shop.page).toHaveURL(/#\/search/);
      await shop.basket.open();

      await expect(shop.basket.heading).toContainText(customer.account.email);
      await expect(shop.basket.item(banana.name).quantity).toHaveText('1');
      await expect(customer.basket.get(customer.basketId)).resolves.toMatchObject({
        data: { Products: [expect.objectContaining({ id: banana.id })] },
      });
    },
  );
});
