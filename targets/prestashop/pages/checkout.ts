import { BasePage } from '@shopguard/core';
import type { Address } from '../data/factories';

/** Payment options the tests use, matched by their label. */
export const PAYMENT = { check: /pay by check/i } as const;

/** The one-page checkout: personal information, addresses, shipping method and payment steps. */
export class CheckoutPage extends BasePage {
  readonly path = '/order';
  readonly addressStep = this.page.locator('#checkout-addresses-step');
  readonly deliveryStep = this.page.locator('#checkout-delivery-step');
  readonly paymentStep = this.page.locator('#checkout-payment-step');
  readonly termsCheckbox = this.paymentStep.getByRole('checkbox', { name: /terms of service/i });
  readonly placeOrderButton = this.page.locator('#payment-confirmation button[type="submit"]');

  override async ready(): Promise<void> {
    await this.addressStep.waitFor();
  }

  /** Fills the first delivery address; names come from the customer account. */
  async enterAddress(address: Address): Promise<void> {
    const form = this.addressStep;
    await form.locator('input[name="address1"]').fill(address.address1);
    await form.locator('input[name="postcode"]').fill(address.postcode);
    await form.locator('input[name="city"]').fill(address.city);
    await form.locator('input[name="phone"]').fill(address.phone);
    await form.locator('button[name="confirm-addresses"]').click();
  }

  /** Keeps the preselected carrier. */
  async confirmShipping(): Promise<void> {
    await this.deliveryStep.locator('button[name="confirmDeliveryOption"]').click();
  }

  async pay(method: RegExp): Promise<void> {
    await this.paymentStep.getByRole('radio', { name: method }).check();
    await this.termsCheckbox.check();
    await this.placeOrderButton.click();
  }
}

export class OrderConfirmationPage extends BasePage {
  /** Reached by redirect only: the URL carries the cart id and a secure key. */
  readonly path = '/order-confirmation';
  readonly heading = this.page.locator('#content-hook_order_confirmation .card-title');
  readonly details = this.page.locator('#order-details');

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  /** The order reference shown in the details, e.g. "XKBKNABJK". */
  async reference(): Promise<string> {
    const text = await this.details.innerText();
    return /reference:\s*([A-Z]+)/i.exec(text)?.[1] ?? '';
  }
}
