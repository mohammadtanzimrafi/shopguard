import { BasePage } from '@shopguard/core';
import { BasketRow } from '../components/basket-row';

export class BasketPage extends BasePage {
  readonly path = '/#/basket';
  /** "Your Basket (<email>)", or "(anonymous)" for guests. */
  readonly heading = this.page.getByRole('heading', { level: 1, name: /^Your Basket/ });
  readonly rows = this.page.locator('app-purchase-basket mat-row');
  /** "Total Price: 3.98¤" */
  readonly total = this.page.locator('#price');
  readonly checkoutButton = this.page.getByRole('button', { name: 'Checkout' });

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  item(productName: string): BasketRow {
    return new BasketRow(this.rows.filter({ has: this.page.getByRole('cell', { name: productName, exact: true }) }));
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
