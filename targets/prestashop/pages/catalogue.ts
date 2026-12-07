import type { Page } from '@playwright/test';
import { BasePage } from '@shopguard/core';

/** Demo products installed with the shop (PS_INSTALL_AUTO=1). */
export const PRODUCTS = {
  hummingbirdTShirt: { id: 1, name: 'Hummingbird printed t-shirt' },
} as const;

export class ProductPage extends BasePage {
  readonly path: string;
  readonly quantity = this.page.locator('#quantity_wanted');
  readonly addToCartButton = this.page.locator('button[data-button-action="add-to-cart"]');
  /** The dialog the theme opens after a product was added. */
  readonly cartModal = this.page.locator('#blockcart-modal');
  readonly proceedToCheckoutLink = this.cartModal.locator('a.btn-primary');

  constructor(page: Page, productId: number = PRODUCTS.hummingbirdTShirt.id) {
    super(page);
    // The controller URL works with and without friendly URLs; the shop redirects to the canonical one.
    this.path = `/index.php?controller=product&id_product=${productId}`;
  }

  override async ready(): Promise<void> {
    await this.addToCartButton.waitFor();
  }

  async addToCart(quantity = 1): Promise<void> {
    await this.quantity.fill(String(quantity));
    await this.addToCartButton.click();
    await this.cartModal.waitFor();
  }

  /** From the add-to-cart dialog to the cart page. */
  async proceedToCart(): Promise<void> {
    await this.proceedToCheckoutLink.click();
  }
}

export class CartPage extends BasePage {
  readonly path = '/cart?action=show';
  readonly items = this.page.locator('.cart-overview .cart-item');
  readonly checkoutButton = this.page.locator('.cart-detailed-actions a.btn-primary');

  override async ready(): Promise<void> {
    await this.page.locator('.cart-grid').waitFor();
  }

  item(name: string) {
    return this.items.filter({ hasText: name });
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
