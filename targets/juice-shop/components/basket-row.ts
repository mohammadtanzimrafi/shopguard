import { BaseComponent } from '@shopguard/core';

/**
 * One line in the basket table. The quantity and remove buttons have no accessible name
 * (docs/bugs/JS-013), so they are found by their icon until the app labels them.
 */
export class BasketRow extends BaseComponent {
  readonly quantity = this.root.locator('.mat-column-quantity');
  readonly price = this.root.locator('.mat-column-price');
  readonly decreaseButton = this.root.locator('button:has([data-icon="minus-square"])');
  readonly increaseButton = this.root.locator('button:has([data-icon="plus-square"])');
  readonly removeButton = this.root.locator('button:has([data-icon="trash-alt"])');

  async increase(): Promise<void> {
    await this.increaseButton.click();
  }

  async decrease(): Promise<void> {
    await this.decreaseButton.click();
  }

  async remove(): Promise<void> {
    await this.removeButton.click();
  }
}
