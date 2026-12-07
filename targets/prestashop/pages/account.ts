import { BasePage } from '@shopguard/core';
import type { Customer } from '../data/factories';

export class RegistrationPage extends BasePage {
  readonly path = '/registration';
  readonly form = this.page.locator('#customer-form');
  readonly firstName = this.form.locator('input[name="firstname"]');
  readonly lastName = this.form.locator('input[name="lastname"]');
  readonly email = this.form.locator('input[name="email"]');
  readonly password = this.form.locator('input[name="password"]');
  /** Consent boxes vary with the installed modules; the form marks the mandatory ones as required. */
  readonly requiredCheckboxes = this.form.locator('input[type="checkbox"][required]');
  readonly saveButton = this.form.locator('button[type="submit"]');

  override async ready(): Promise<void> {
    await this.firstName.waitFor();
  }

  async register(customer: Customer): Promise<void> {
    await this.firstName.fill(customer.firstName);
    await this.lastName.fill(customer.lastName);
    await this.email.fill(customer.email);
    await this.password.fill(customer.password);
    for (const checkbox of await this.requiredCheckboxes.all()) await checkbox.check();
    await this.saveButton.click();
  }
}
