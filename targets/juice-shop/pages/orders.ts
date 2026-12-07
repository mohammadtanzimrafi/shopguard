import type { Locator } from '@playwright/test';
import { BasePage } from '@shopguard/core';
import { rowWithCell } from '../components/table';

export class OrderHistoryPage extends BasePage {
  readonly path = '/#/order-history';
  readonly heading = this.page.getByText('Order History', { exact: true });
  readonly orders = this.page.locator('app-order-history .table-container');
  readonly noOrders = this.page.getByText('No results found', { exact: true });

  override async ready(): Promise<void> {
    await this.orders.first().or(this.noOrders).waitFor();
  }

  /** One order block, found by its confirmation id. */
  order(orderId: string): Locator {
    return this.orders.filter({ hasText: `#${orderId}` });
  }

  async track(orderId: string): Promise<void> {
    await this.order(orderId).getByRole('button', { name: 'Track Your Order' }).click();
  }
}

export class TrackResultPage extends BasePage {
  readonly path = '/#/track-result/new';
  readonly heading = this.page.getByRole('heading', { level: 1, name: /^Search Results/ });
  readonly orderId = this.heading.getByRole('code');

  override async ready(): Promise<void> {
    await this.heading.waitFor();
  }

  product(name: string): Locator {
    return rowWithCell(this.page, name);
  }
}
