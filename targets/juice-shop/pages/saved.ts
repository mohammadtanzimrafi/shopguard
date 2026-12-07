import type { Locator } from '@playwright/test';
import { BasePage } from '@shopguard/core';
import { CardForm } from '../components/card-form';
import { rowWithCell } from '../components/table';

/** Address book under "Orders & Payment". */
export class SavedAddressesPage extends BasePage {
  readonly path = '/#/address/saved';
  readonly heading = this.page.getByRole('heading', { name: 'My saved addresses' });
  readonly addNewButton = this.page.getByRole('button', { name: 'Add a new address' });

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  address(fullName: string): Locator {
    return rowWithCell(this.page, fullName);
  }

  /** The delete button has no accessible name (docs/bugs/JS-013); it is the trash icon. */
  async remove(fullName: string): Promise<void> {
    await this.address(fullName).locator('button:has([data-icon="trash-alt"])').click();
  }
}

/** Saved payment cards under "Orders & Payment". */
export class SavedCardsPage extends BasePage {
  readonly path = '/#/saved-payment-methods';
  readonly heading = this.page.getByRole('heading', { name: 'My Payment Options' });
  readonly addCardToggle = this.page.getByRole('button', { name: 'Add new card Add a credit or debit card' });
  readonly cardForm = new CardForm(this.page.locator('app-payment-method'));

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  /** A saved card row by its holder's name (cards share test numbers, so the masked number is ambiguous). */
  card(holder: string): Locator {
    return rowWithCell(this.page, holder);
  }
}
