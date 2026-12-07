import { meta } from '@shopguard/core';
import type { JuiceShopApi } from '../../api';
import { addressFactory, cardFactory } from '../../data/factories';
import { expect, test, type Seed } from '../../fixtures';
import type { JuiceShop } from '../../pages';
import type { Product } from '../../schemas';

type DeliveryName = 'One Day Delivery' | 'Fast Delivery' | 'Standard Delivery';

interface Arranged {
  addressName?: string;
  cardHolder?: string;
}

/**
 * One row of the checkout decision table: how the address is provided, how the order is paid,
 * and which delivery speed is chosen. Each row runs as its own test with a fresh customer.
 */
interface Variant {
  title: string;
  delivery: DeliveryName;
  arrange(customer: JuiceShopApi, seed: Seed, product: Product): Promise<Arranged>;
  chooseAddress(shop: JuiceShop, arranged: Arranged): Promise<void>;
  pay(shop: JuiceShop, arranged: Arranged): Promise<void>;
}

const savedAddress = async (shop: JuiceShop, { addressName = '' }: Arranged) => shop.addressSelect.choose(addressName);
const savedCard = async (shop: JuiceShop, { cardHolder = '' }: Arranged) => shop.payment.payWithCard(cardHolder);

const VARIANTS: Variant[] = [
  {
    title: 'saved address, saved card, standard delivery',
    delivery: 'Standard Delivery',
    arrange: async (customer, seed) => {
      const [address, card] = await Promise.all([seed.address(customer), seed.card(customer)]);
      return { addressName: address.fullName, cardHolder: card.holder };
    },
    chooseAddress: savedAddress,
    pay: savedCard,
  },
  {
    title: 'new address, saved card, one-day delivery',
    delivery: 'One Day Delivery',
    arrange: async (customer, seed) => ({ cardHolder: (await seed.card(customer)).holder }),
    chooseAddress: async (shop) => {
      const address = addressFactory();
      await shop.addressSelect.addNewButton.click();
      await shop.addressForm.save(address);
      await shop.addressSelect.choose(address.fullName);
    },
    pay: savedCard,
  },
  {
    title: 'saved address, new card, fast delivery',
    delivery: 'Fast Delivery',
    arrange: async (customer, seed) => ({ addressName: (await seed.address(customer)).fullName }),
    chooseAddress: savedAddress,
    pay: async (shop) => {
      const card = cardFactory();
      await shop.payment.addCard(card);
      await shop.payment.payWithCard(card.fullName);
    },
  },
  {
    title: 'saved address, wallet, standard delivery',
    delivery: 'Standard Delivery',
    arrange: async (customer, seed, product) => {
      const [address, card] = await Promise.all([seed.address(customer), seed.card(customer)]);
      await customer.orders.topUpWallet(Math.ceil(product.price) + 10, card.id);
      return { addressName: address.fullName };
    },
    chooseAddress: savedAddress,
    pay: (shop) => shop.payment.payWithWallet(),
  },
];

const price = (amount: number) => `${amount.toFixed(2)}¤`;

test.describe('Checkout journeys', () => {
  for (const variant of VARIANTS) {
    test(
      `a customer checks out with ${variant.title}`,
      meta({ story: ['US-15', 'US-16', 'US-17', 'US-18', 'US-19', 'US-20'], tags: ['@e2e', '@smoke'] }),
      async ({ freshCustomer, seed, shopAs }) => {
        const customer = await freshCustomer();
        const product = await seed.product(customer);
        const arranged = await variant.arrange(customer, seed, product);
        const shipping = await customer.delivery.price(variant.delivery);
        await customer.basket.addItem({ basketId: customer.basketId, productId: product.id, quantity: 1 });
        const shop = await shopAs(customer);
        await shop.basket.open();

        await shop.basket.checkout();
        await variant.chooseAddress(shop, arranged);
        await shop.delivery.choose(variant.delivery);
        await variant.pay(shop, arranged);
        await expect(shop.orderSummary.amount('Items')).toHaveText(price(product.price));
        await expect(shop.orderSummary.amount('Delivery')).toHaveText(price(shipping));
        await expect(shop.orderSummary.amount('Total Price')).toHaveText(price(product.price + shipping));
        await shop.orderSummary.placeOrder();

        await expect(shop.orderCompletion.heading).toBeVisible();
        await expect(shop.orderCompletion.line(product.name)).toBeVisible();
        await expect(shop.header.basketCount).toHaveText('0');
        const { data: orders } = await customer.orders.history();
        expect(orders).toEqual([
          expect.objectContaining({ orderId: shop.orderCompletion.orderId(), deliveryPrice: shipping }),
        ]);
      },
    );
  }
});
