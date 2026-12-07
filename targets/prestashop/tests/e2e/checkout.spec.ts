import { expect, meta, requireCapability, test } from '@shopguard/core';
import { Header } from '../../components/header';
import { addressFactory, customerFactory } from '../../data/factories';
import {
  CartPage,
  CheckoutPage,
  OrderConfirmationPage,
  PAYMENT,
  PRODUCTS,
  ProductPage,
  RegistrationPage,
} from '../../pages';

test.describe('Checkout journey', () => {
  test.beforeEach(({ target }) => requireCapability(target, 'checkout'));

  test(
    'a visitor registers, buys a product and receives an order confirmation',
    meta({ story: ['US-01', 'US-10', 'US-20'], tags: ['@e2e', '@regression'] }),
    async ({ guestPage: page }) => {
      const customer = customerFactory();
      const header = new Header(page);
      const product = PRODUCTS.hummingbirdTShirt;

      await test.step('register an account', async () => {
        const registration = await new RegistrationPage(page).open();
        await registration.register(customer);
        await expect(header.accountLink).toContainText(customer.lastName);
      });

      await test.step('add a product to the cart', async () => {
        const productPage = await new ProductPage(page, product.id).open();
        await productPage.addToCart();
        await productPage.proceedToCart();
        await expect(new CartPage(page).item(product.name)).toHaveCount(1);
        await expect(header.cartCount).toHaveText('(1)');
      });

      await test.step('check out with an address, the default carrier and a cheque', async () => {
        await new CartPage(page).proceedToCheckout();
        const checkout = new CheckoutPage(page);
        await checkout.ready();
        await checkout.enterAddress(addressFactory());
        await checkout.confirmShipping();
        await checkout.pay(PAYMENT.check);
      });

      await test.step('see the order confirmation', async () => {
        const confirmation = new OrderConfirmationPage(page);
        await confirmation.ready();
        await expect(confirmation.heading).toContainText(/your order is confirmed/i);
        expect(await confirmation.reference()).toMatch(/^[A-Z]{9}$/);
      });
    },
  );
});
