import type { Locator, Page } from '@playwright/test';
import { BaseComponent } from '@shopguard/core';

/** A product tile in the catalogue grid. */
export class ProductCard extends BaseComponent {
  readonly name = this.root.locator('.name');
  readonly price = this.root.locator('.price');
  readonly addToBasketButton = this.root.getByRole('button', { name: 'Add to Basket' });
  readonly detailsButton = this.root.getByRole('button', { name: 'Click for more information about the product' });

  async addToBasket(): Promise<void> {
    await this.addToBasketButton.click();
  }

  async openDetails(): Promise<ProductDialog> {
    await this.detailsButton.click();
    return new ProductDialog(this.page);
  }
}

/** The product details dialog with its reviews. */
export class ProductDialog extends BaseComponent {
  readonly title = this.root.getByRole('heading', { level: 1 });
  readonly price = this.root.getByText(/^\d+\.\d{2}¤$/);
  readonly reviewsToggle = this.root.getByRole('button', { name: /^Reviews/ });
  readonly reviews = this.root.getByRole('region', { name: /^Reviews/ });
  readonly reviewInput = this.root.getByRole('textbox', { name: 'Text field to review a product' });
  readonly submitReviewButton = this.root.getByRole('button', { name: 'Send the review' });

  constructor(page: Page) {
    super(page.getByRole('dialog'));
  }

  async showReviews(): Promise<void> {
    if ((await this.reviewsToggle.getAttribute('aria-expanded')) !== 'true') await this.reviewsToggle.click();
  }

  /** A review (author e-mail and message), found by its exact message. */
  review(message: string): Locator {
    return this.reviews.locator('.comment').filter({ has: this.page.getByText(message, { exact: true }) });
  }

  async writeReview(message: string): Promise<void> {
    await this.reviewInput.fill(message);
    await this.submitReviewButton.click();
  }
}
