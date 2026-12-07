import { expectApiError, knownDefect, meta } from '@shopguard/core';
import { PRODUCTS, addressFactory } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

/**
 * Horizontal (customer vs customer) and vertical (customer vs admin) access control.
 * "customer" and "customerB" are two independent accounts of the same worker.
 * Juice Shop refuses some cross-account calls with 400 "Malicious activity detected", so 400 counts as refused.
 */
const REFUSED = [400, 401, 403, 404];

test.describe('Access control API', () => {
  test.describe('between customers', () => {
    test(
      "a customer cannot read another customer's basket",
      meta({ story: 'US-26', tags: ['@api', '@security'] }),
      async ({ api }) => {
        knownDefect(DEFECTS.basketRead);
        const alice = await api('customer');
        const bob = await api('customerB');

        await expectApiError(bob.basket.get(alice.basketId), REFUSED);
      },
    );

    test(
      "a customer cannot add products to another customer's basket",
      meta({ story: 'US-26', tags: ['@api', '@security'] }),
      async ({ api }) => {
        const alice = await api('customer');
        const bob = await api('customerB');

        await expectApiError(
          bob.basket.addItem({ basketId: alice.basketId, productId: PRODUCTS.bananaJuice.id, quantity: 1 }),
          REFUSED,
        );
      },
    );

    test(
      "a customer cannot change another customer's basket item",
      meta({ story: 'US-26', tags: ['@api', '@security'] }),
      async ({ api, seed }) => {
        knownDefect(DEFECTS.basketItemWrite);
        const alice = await api('customer');
        const bob = await api('customerB');
        const item = await seed.basketItem(alice, PRODUCTS.bananaJuice.id);

        await expectApiError(bob.basket.updateItem(item.id, 5), REFUSED);
      },
    );

    test(
      "a customer cannot read or delete another customer's address",
      meta({ story: 'US-27', tags: ['@api', '@security'] }),
      async ({ api, seed }) => {
        const alice = await api('customer');
        const bob = await api('customerB');
        const address = await seed.address(alice);

        await expectApiError(bob.addresses.get(address.id), REFUSED);
        await expectApiError(bob.addresses.remove(address.id), REFUSED);
        await expect(alice.addresses.get(address.id)).resolves.toMatchObject({ data: { id: address.id } });
      },
    );

    test(
      "a customer cannot change another customer's address",
      meta({ story: 'US-27', tags: ['@api', '@security'] }),
      async ({ freshCustomer }) => {
        knownDefect(DEFECTS.addressTakeover);
        const [alice, bob] = await Promise.all([freshCustomer(), freshCustomer()]);
        // No seed cleanup: if the defect strikes, the address no longer belongs to Alice. Both accounts are throwaway.
        const { data: address } = await alice.addresses.create(addressFactory());

        await expectApiError(bob.addresses.update(address.id, { city: 'Elsewhere' }), REFUSED);
        await expect(alice.addresses.get(address.id)).resolves.toMatchObject({
          data: { id: address.id, city: address.city },
        });
      },
    );

    test(
      "a customer cannot read or delete another customer's card",
      meta({ story: 'US-27', tags: ['@api', '@security'] }),
      async ({ api, seed }) => {
        const alice = await api('customer');
        const bob = await api('customerB');
        const card = await seed.card(alice);

        await expectApiError(bob.cards.get(card.id), REFUSED);
        await expectApiError(bob.cards.remove(card.id), REFUSED);
        await expect(alice.cards.get(card.id)).resolves.toMatchObject({ data: { id: card.id } });
      },
    );

    test(
      "a customer's order history holds only their own orders",
      meta({ story: 'US-28', tags: ['@api', '@security'] }),
      async ({ freshCustomer, seed }) => {
        const alice = await freshCustomer();
        const bob = await freshCustomer();
        await seed.order(alice);

        await expect(bob.orders.history()).resolves.toMatchObject({ data: [] });
      },
    );

    test(
      "a customer cannot read another customer's profile",
      meta({ story: 'US-28', tags: ['@api', '@security'] }),
      async ({ api }) => {
        knownDefect(DEFECTS.userRead);
        const alice = await api('customer');
        const bob = await api('customerB');

        await expectApiError(bob.users.get(Number(alice.account.id)), REFUSED);
      },
    );
  });

  test.describe('customers and admin-only endpoints', () => {
    test(
      'a customer cannot list all user accounts',
      meta({ story: ['US-29', 'US-24'], tags: ['@api', '@security'] }),
      async ({ api }) => {
        knownDefect(DEFECTS.userList);
        const customer = await api('customer');

        await expectApiError(customer.users.list(), [401, 403]);
      },
    );

    test(
      "a customer cannot read every account's login details",
      meta({ story: ['US-29', 'US-24'], tags: ['@api', '@security'] }),
      async ({ api }) => {
        knownDefect(DEFECTS.authenticationDetails);
        const customer = await api('customer');

        await expectApiError(customer.users.authenticationDetails(), [401, 403]);
      },
    );

    test(
      "a customer cannot list all customers' orders",
      meta({ story: 'US-29', tags: ['@api', '@security'] }),
      async ({ api }) => {
        const customer = await api('customer');

        await expectApiError(customer.orders.all(), [401, 403]);
      },
    );

    test(
      'a customer cannot delete products',
      meta({ story: 'US-29', tags: ['@api', '@security'] }),
      async ({ api }) => {
        const customer = await api('customer');

        await expectApiError(customer.products.remove(PRODUCTS.appleJuice.id), [401, 403]);
      },
    );

    test(
      'a customer cannot change product prices',
      meta({ story: 'US-29', tags: ['@api', '@security'] }),
      async ({ api }) => {
        knownDefect(DEFECTS.productTampering);
        const customer = await api('customer');
        const { data: product } = await customer.products.get(PRODUCTS.appleJuice.id);

        // Sends the current price, so the shared catalogue stays intact even though the call is accepted today.
        await expectApiError(customer.products.update(product.id, { price: product.price }), [401, 403]);
      },
    );

    test(
      'the admin can list all user accounts',
      meta({ story: 'US-25', tags: ['@api', '@regression'] }),
      async ({ api }) => {
        const admin = await api('admin');

        const { data: users } = await admin.users.list();

        expect(users.map((user) => user.role)).toContain('admin');
      },
    );

    test(
      "the admin can read the accounts' login details",
      meta({ story: 'US-25', tags: ['@api', '@regression'] }),
      async ({ api }) => {
        const admin = await api('admin');

        const { data: users } = await admin.users.authenticationDetails();

        expect(users.map((user) => user.email)).toContain(admin.account.email);
      },
    );
  });

  test.describe('guests', () => {
    test(
      'a guest cannot read baskets, addresses, cards or order history',
      meta({ story: 'US-23', tags: ['@api', '@security'] }),
      async ({ api }) => {
        const guest = await api('guest');
        const customer = await api('customer');

        await expectApiError(guest.basket.get(customer.basketId), [401, 403]);
        await expectApiError(guest.addresses.list(), [401, 403]);
        await expectApiError(guest.cards.list(), [401, 403]);
        // Juice Shop answers 500 here; any refusal is acceptable for access control.
        await expectApiError(guest.orders.history(), [401, 403, 500]);
      },
    );
  });
});
