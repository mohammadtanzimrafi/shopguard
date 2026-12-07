import type { Locator } from '@playwright/test';
import { BasePage } from '@shopguard/core';
import type { NewAddress, NewCard } from '../api/clients';
import { CardForm } from '../components/card-form';
import { rowWithCell } from '../components/table';

/** Checkout step 1: pick a saved address or add one. */
export class AddressSelectPage extends BasePage {
  readonly path = '/#/address/select';
  readonly heading = this.page.getByRole('heading', { name: 'Select an address' });
  readonly addNewButton = this.page.getByRole('button', { name: 'Add a new address' });
  readonly continueButton = this.page.getByRole('button', { name: 'Proceed to payment selection' });

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  address(fullName: string): Locator {
    return rowWithCell(this.page, fullName);
  }

  async choose(fullName: string): Promise<void> {
    await this.address(fullName).getByRole('radio').check();
    await this.continueButton.click();
  }
}

/** The address form, reached from checkout or the address book. */
export class AddressFormPage extends BasePage {
  readonly path = '/#/address/create';
  readonly country = this.page.getByRole('textbox', { name: 'Country' });
  readonly fullName = this.page.getByRole('textbox', { name: 'Name' });
  readonly mobile = this.page.getByRole('spinbutton', { name: 'Mobile Number' });
  readonly zipCode = this.page.getByRole('textbox', { name: 'ZIP Code' });
  readonly street = this.page.getByRole('textbox', { name: 'Address' });
  readonly city = this.page.getByRole('textbox', { name: 'City' });
  readonly state = this.page.getByRole('textbox', { name: 'State' });
  readonly submitButton = this.page.getByRole('button', { name: 'Submit' });

  override async ready(): Promise<void> {
    await this.country.waitFor();
  }

  async save(address: NewAddress): Promise<void> {
    await this.country.fill(address.country);
    await this.fullName.fill(address.fullName);
    await this.mobile.fill(String(address.mobileNum));
    await this.zipCode.fill(address.zipCode);
    await this.street.fill(address.streetAddress);
    await this.city.fill(address.city);
    await this.state.fill(address.state ?? '');
    await this.submitButton.click();
  }
}

/** Checkout step 2: delivery speed. */
export class DeliveryMethodPage extends BasePage {
  readonly path = '/#/delivery-method';
  readonly heading = this.page.getByRole('heading', { name: 'Choose a delivery speed' });
  // The app labels this "continue" button as "Proceed to delivery method selection".
  readonly continueButton = this.page.getByRole('button', { name: 'Proceed to delivery method selection' });

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  method(name: string): Locator {
    return rowWithCell(this.page, name);
  }

  async choose(name: string): Promise<void> {
    await this.method(name).getByRole('radio').check();
    await this.continueButton.click();
  }
}

/** Checkout step 3: saved card, new card or wallet. */
export class PaymentPage extends BasePage {
  readonly path = '/#/payment/shop';
  readonly heading = this.page.getByRole('heading', { name: 'My Payment Options' });
  readonly payWithWalletButton = this.page.getByRole('button', { name: /^Pay \d/ });
  readonly addCardToggle = this.page.getByRole('button', { name: 'Add new card Add a credit or debit card' });
  readonly continueButton = this.page.getByRole('button', { name: 'Proceed to review' });
  readonly cardForm = new CardForm(this.page.locator('app-payment-method'));

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  /** A saved card row by its holder's name (cards share test numbers, so the masked number is ambiguous). */
  card(holder: string): Locator {
    return rowWithCell(this.page, holder);
  }

  async payWithCard(holder: string): Promise<void> {
    await this.card(holder).getByRole('radio').check();
    await this.continueButton.click();
  }

  async payWithWallet(): Promise<void> {
    await this.payWithWalletButton.click();
  }

  async addCard(card: NewCard): Promise<void> {
    await this.addCardToggle.click();
    await this.cardForm.save(card);
  }
}

/** Checkout step 4: review before placing the order. */
export class OrderSummaryPage extends BasePage {
  readonly path = '/#/order-summary';
  readonly placeOrderButton = this.page.getByRole('button', { name: 'Complete your purchase' });

  override async ready(): Promise<void> {
    await this.placeOrderButton.waitFor();
  }

  /** Amount of a summary line: 'Items', 'Delivery', 'Promotion' or 'Total Price'. */
  amount(line: 'Items' | 'Delivery' | 'Promotion' | 'Total Price'): Locator {
    return rowWithCell(this.page, line).getByRole('cell').last();
  }

  async placeOrder(): Promise<void> {
    await this.placeOrderButton.click();
  }
}

export class OrderCompletionPage extends BasePage {
  readonly path = '/#/order-completion';
  readonly heading = this.page.getByRole('heading', { name: 'Thank you for your purchase!' });

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  /** The confirmation id, taken from the URL (/#/order-completion/<id>). */
  orderId(): string {
    const id = /#\/order-completion\/([^/?]+)/.exec(this.page.url())?.[1];
    if (!id) throw new Error(`No order id in ${this.page.url()}`);
    return id;
  }

  /** A product line of the confirmed order. */
  line(productName: string): Locator {
    return rowWithCell(this.page, productName);
  }
}
