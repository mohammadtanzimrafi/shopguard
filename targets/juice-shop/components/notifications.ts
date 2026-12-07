import type { Page } from '@playwright/test';
import { BaseComponent } from '@shopguard/core';

/** Snack-bar messages such as "Placed Apple Juice (1000ml) into basket." */
export class Notifications extends BaseComponent {
  /** The newest message. */
  readonly latest = this.root.last();

  constructor(page: Page) {
    super(page.locator('.mat-mdc-snack-bar-container'));
  }
}
