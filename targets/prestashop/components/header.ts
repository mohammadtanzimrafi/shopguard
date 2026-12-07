import type { Page } from '@playwright/test';
import { BaseComponent } from '@shopguard/core';

/** The classic theme's header: the account link and the cart summary. */
export class Header extends BaseComponent {
  /** The customer's name, linking to the account page; present only when signed in. */
  readonly accountLink = this.root.locator('.user-info a.account');
  /** "(n)" next to the cart: the number of products in it. */
  readonly cartCount = this.root.locator('.blockcart .cart-products-count').first();

  constructor(page: Page) {
    super(page.locator('#header'));
  }
}
