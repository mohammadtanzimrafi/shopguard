import { BasePage } from '@shopguard/core';
import { ProductCard } from '../components/product';

/** The product grid: all products at /#/search, filtered ones at /#/search?q=. */
export class SearchPage extends BasePage {
  readonly path = '/#/search';
  readonly main = this.page.getByRole('main');
  readonly products = this.main.getByRole('article');
  readonly title = this.main.getByText(/^Search Results -/);
  readonly noResults = this.main.getByText('No results found');
  /** Paginator range, e.g. "1 – 3 of 3". */
  readonly range = this.main.getByRole('status');

  override async ready(): Promise<void> {
    await this.products.first().or(this.noResults).waitFor();
  }

  async searchFor(query: string): Promise<this> {
    await this.page.goto(`${this.path}?q=${encodeURIComponent(query)}`);
    await this.ready();
    return this;
  }

  /** A product tile by its exact name ("Apple Juice (1000ml)" must not match "Pineapple Juice (1000ml)"). */
  product(name: string): ProductCard {
    return new ProductCard(this.products.filter({ has: this.page.getByText(name, { exact: true }) }));
  }
}
