import type { Locator, Page } from '@playwright/test';

/** The table row that has a cell with exactly this text (Juice Shop lists addresses, cards and orders as tables). */
export function rowWithCell(page: Page, text: string): Locator {
  return page.getByRole('row').filter({ has: page.getByRole('cell', { name: text, exact: true }) });
}
