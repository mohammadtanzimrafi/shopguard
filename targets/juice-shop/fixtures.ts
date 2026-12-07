import type { APIRequestContext } from '@playwright/test';
import { createRoleSession, test as base, type Persona } from '@shopguard/core';
import { JuiceShopApi } from './api';
import { DELIVERY, addressFactory, cardFactory } from './data/factories';
import { JuiceShop } from './pages';
import type { Product } from './schemas';

export interface JuiceShopFixtures {
  /** Typed API clients acting as a persona of this worker. */
  api: (persona: Persona) => Promise<JuiceShopApi>;
  /**
   * A brand-new customer for tests that change the account itself (password, wallet, orders),
   * so the shared worker customer stays predictable. Pass it to shopAs() to use it in a browser.
   */
  freshCustomer: () => Promise<JuiceShopApi>;
  /** Page objects on a new browser page, signed in as a persona or as a fresh customer. */
  shopAs: (who: Persona | JuiceShopApi) => Promise<JuiceShop>;
  /** Arrange-through-API helpers; every record they create is removed after the test. */
  seed: Seed;
}

export interface Seed {
  address(api: JuiceShopApi): Promise<{ id: number; fullName: string }>;
  /** A saved card; every factory card has the same test number, so pages find it by its holder. */
  card(api: JuiceShopApi): Promise<{ id: number; holder: string }>;
  basketItem(api: JuiceShopApi, productId: number, quantity?: number): Promise<{ id: number }>;
  /** A listed product with the most stock and no per-customer limit, so repeated checkouts never run dry. */
  product(api: JuiceShopApi): Promise<Product>;
  /** A placed order (one item, saved card, standard delivery) for the customer. */
  order(api: JuiceShopApi): Promise<{ orderId: string; product: Product }>;
}

let freshSequence = 100;

export const test = base.extend<JuiceShopFixtures>({
  api: async ({ apiAs, sessions }, use) => {
    await use(async (persona) => new JuiceShopApi(await apiAs(persona), await sessions.get(persona)));
  },

  freshCustomer: async ({ playwright, config, target }, use, testInfo) => {
    const opened: APIRequestContext[] = [];
    await use(async () => {
      const request = await playwright.request.newContext({ baseURL: config.baseURL });
      opened.push(request);
      const deps = { config, target, request, workerIndex: testInfo.workerIndex };
      const session = await createRoleSession('customer', deps, ++freshSequence);
      const authed = await playwright.request.newContext({
        baseURL: config.baseURL,
        extraHTTPHeaders: session.headers,
        storageState: session.storageState,
      });
      opened.push(authed);
      return new JuiceShopApi(authed, session);
    });
    await Promise.all(opened.map((request) => request.dispose()));
  },

  shopAs: async ({ pageAs }, use) => {
    await use(async (who) => new JuiceShop(await pageAs(typeof who === 'string' ? who : who.session)));
  },

  seed: async ({ cleanup }, use) => {
    const seed: Seed = {
      async address(api) {
        const { data } = await api.addresses.create(addressFactory());
        cleanup.add(`address ${data.id}`, () => api.addresses.remove(data.id));
        return { id: data.id, fullName: data.fullName };
      },
      async card(api) {
        const card = cardFactory();
        const { data } = await api.cards.create(card);
        cleanup.add(`card ${data.id}`, () => api.cards.remove(data.id));
        return { id: data.id, holder: card.fullName };
      },
      async basketItem(api, productId, quantity = 1) {
        const { data } = await api.basket.addItem({ basketId: api.basketId, productId, quantity });
        cleanup.add(`basket item ${data.id}`, () => api.basket.removeItem(data.id));
        return { id: data.id };
      },
      async product(api) {
        const [{ data: stock }, { data: catalogue }] = await Promise.all([
          api.products.stock(),
          api.products.search(''),
        ]);
        const unlimited = new Map(stock.filter((s) => s.limitPerUser === null).map((s) => [s.ProductId, s.quantity]));
        const [best] = catalogue
          .filter((product) => unlimited.has(product.id))
          .sort((a, b) => (unlimited.get(b.id) ?? 0) - (unlimited.get(a.id) ?? 0));
        if (!best) throw new Error('No product without a per-customer limit is in stock');
        return best;
      },
      async order(api) {
        const [product, address, card] = await Promise.all([seed.product(api), seed.address(api), seed.card(api)]);
        // Checkout consumes the basket item, so it gets no cleanup entry.
        await api.basket.addItem({ basketId: api.basketId, productId: product.id, quantity: 1 });
        const { orderConfirmation } = await api.basket.checkout(api.basketId, {
          paymentId: card.id,
          addressId: address.id,
          deliveryMethodId: DELIVERY.standard,
        });
        return { orderId: orderConfirmation, product };
      },
    };
    await use(seed);
  },
});

export { expect } from '@shopguard/core';
