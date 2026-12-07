import { BaseComponent } from '@shopguard/core';
import type { NewCard } from '../api/clients';

/** The "Add new card" form on the payment and saved-cards pages. */
export class CardForm extends BaseComponent {
  readonly fullName = this.root.getByRole('textbox', { name: 'Name', exact: true });
  readonly number = this.root.getByRole('spinbutton', { name: 'Card Number' });
  readonly month = this.root.getByRole('combobox', { name: 'Expiry Month' });
  readonly year = this.root.getByRole('combobox', { name: 'Expiry Year' });
  readonly submitButton = this.root.getByRole('button', { name: 'Submit' });

  async save(card: NewCard): Promise<void> {
    await this.fullName.fill(card.fullName);
    await this.number.fill(String(card.cardNum));
    await this.month.selectOption(String(card.expMonth));
    await this.year.selectOption(String(card.expYear));
    await this.submitButton.click();
  }
}
