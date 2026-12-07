import type { Page } from '@playwright/test';
import { BaseComponent } from '@shopguard/core';

/** The page the app shows instead of content a visitor may not see, e.g. "403 Please login to view this page." */
export class ErrorPage extends BaseComponent {
  constructor(page: Page) {
    super(page.locator('app-error-page'));
  }
}
