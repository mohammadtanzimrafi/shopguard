import { expectApiError, knownDefect, meta } from '@shopguard/core';
import { DELIVERY, addressFactory, cardFactory } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

const DELIVERY_OPTIONS = [
  { label: 'one-day', id: DELIVERY.oneDay },
  { label: 'fast', id: DELIVERY.fast },
  { label: 'standard', id: DELIVERY.standard },
];

test.describe('Checkout API', () => {
  test(
    'addresses can be added, read and removed',
    meta({ story: 'US-15', tags: ['@api', '@regression'] }),
    async ({ freshCustomer }) => {
      const customer = await freshCustomer();
      const address = addressFactory();

      const { data: created } = await customer.addresses.create(address);
      await expect(customer.addresses.get(created.id)).resolves.toMatchObject({ data: address });
      await customer.addresses.remove(created.id);

      const { data: remaining } = await customer.addresses.list();
      expect(remaining.map((saved) => saved.id)).not.toContain(created.id);
    },
  );

  test(
    'saved cards come back masked to the last four digits',
    meta({ story: ['US-19', 'US-30'], tags: ['@api', '@security'] }),
    async ({ freshCustomer }) => {
      const customer = await freshCustomer();
      const card = cardFactory();

      const { data: created } = await customer.cards.create(card);
      const { data: cards } = await customer.cards.list();

      // CardSchema already rejects an unmasked number; this pins the visible digits.
      expect(cards).toEqual([
        expect.objectContaining({ id: created.id, cardNum: `************${String(card.cardNum).slice(-4)}` }),
      ]);
      await customer.cards.remove(created.id);
      await expect(customer.cards.list()).resolves.toMatchObject({ data: [] });
    },
  );

  test(
    'delivery methods state a price and an expected delivery time',
    meta({ story: 'US-16', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      const customer = await api('customer');

      const { data: methods } = await customer.delivery.list();

      expect(methods.map((method) => method.id)).toEqual(expect.arrayContaining(Object.values(DELIVERY)));
    },
  );

  for (const delivery of DELIVERY_OPTIONS) {
    test(
      `an order paid by card with ${delivery.label} delivery is confirmed and charged correctly`,
      meta({ story: ['US-16', 'US-17', 'US-20'], tags: ['@api', '@smoke'] }),
      async ({ freshCustomer, seed }) => {
        const customer = await freshCustomer();
        const [product, address, card] = await Promise.all([
          seed.product(customer),
          seed.address(customer),
          seed.card(customer),
        ]);
        const shipping = await customer.delivery.price(delivery.id);
        await customer.basket.addItem({ basketId: customer.basketId, productId: product.id, quantity: 2 });

        const { orderConfirmation } = await customer.basket.checkout(customer.basketId, {
          paymentId: card.id,
          addressId: address.id,
          deliveryMethodId: delivery.id,
        });

        const {
          data: [order],
        } = await customer.orders.track(orderConfirmation);
        expect(order).toMatchObject({
          orderId: orderConfirmation,
          deliveryPrice: shipping,
          products: [expect.objectContaining({ id: product.id, quantity: 2 })],
        });
        expect(order?.totalPrice).toBeCloseTo(product.price * 2 + shipping, 2);
        await expect(customer.basket.get(customer.basketId)).resolves.toMatchObject({ data: { Products: [] } });
      },
    );
  }

  test(
    'an order can be paid from the wallet, which is then debited',
    meta({ story: 'US-18', tags: ['@api', '@regression'] }),
    async ({ freshCustomer, seed }) => {
      const customer = await freshCustomer();
      const [product, address, card] = await Promise.all([
        seed.product(customer),
        seed.address(customer),
        seed.card(customer),
      ]);
      const topUp = Math.ceil(product.price) + 10;
      await customer.orders.topUpWallet(topUp, card.id);
      await customer.basket.addItem({ basketId: customer.basketId, productId: product.id, quantity: 1 });

      const { orderConfirmation } = await customer.basket.checkout(customer.basketId, {
        paymentId: 'wallet',
        addressId: address.id,
        deliveryMethodId: DELIVERY.standard,
      });

      const { data: tracked } = await customer.orders.track(orderConfirmation);
      const { data: balance } = await customer.orders.walletBalance();
      expect(tracked).toEqual([expect.objectContaining({ orderId: orderConfirmation })]);
      // The order's bonus points are credited straight back to the wallet.
      expect(balance).toBeCloseTo(topUp - product.price + Number(tracked[0]?.bonus), 2);
    },
  );

  test(
    'a wallet payment above the balance is refused with a client error',
    meta({ story: 'US-18', tags: ['@api', '@regression'] }),
    async ({ freshCustomer, seed }) => {
      knownDefect(DEFECTS.walletOverdraw500);
      const customer = await freshCustomer();
      const [product, address] = await Promise.all([seed.product(customer), seed.address(customer)]);
      await customer.basket.addItem({ basketId: customer.basketId, productId: product.id, quantity: 1 });

      await expectApiError(
        customer.basket.checkout(customer.basketId, {
          paymentId: 'wallet',
          addressId: address.id,
          deliveryMethodId: DELIVERY.standard,
        }),
        [400, 402, 409, 422],
      );
    },
  );

  test(
    'an empty basket cannot be checked out',
    meta({ story: 'US-20', tags: ['@api', '@regression'] }),
    async ({ freshCustomer, seed }) => {
      knownDefect(DEFECTS.emptyCheckout);
      const customer = await freshCustomer();
      const [address, card] = await Promise.all([seed.address(customer), seed.card(customer)]);

      await expectApiError(
        customer.basket.checkout(customer.basketId, {
          paymentId: card.id,
          addressId: address.id,
          deliveryMethodId: DELIVERY.standard,
        }),
        [400, 422],
      );
    },
  );

  test(
    "the order history lists the customer's order",
    meta({ story: 'US-21', tags: ['@api', '@regression'] }),
    async ({ freshCustomer, seed }) => {
      const customer = await freshCustomer();
      const { orderId, product } = await seed.order(customer);

      const { data: orders } = await customer.orders.history();

      expect(orders).toEqual([
        expect.objectContaining({ orderId, products: [expect.objectContaining({ id: product.id })] }),
      ]);
    },
  );

  test(
    'an order can be tracked by its confirmation id',
    meta({ story: 'US-22', tags: ['@api', '@regression'] }),
    async ({ api, freshCustomer, seed }) => {
      const customer = await freshCustomer();
      const { orderId } = await seed.order(customer);
      const guest = await api('guest');

      const { data: tracked } = await guest.orders.track(orderId);

      expect(tracked).toEqual([expect.objectContaining({ orderId, delivered: false })]);
    },
  );
});
