import type { Locator, Page } from '@playwright/test';

/**
 * Page objects hold locators and actions; tests hold assertions.
 * A lint rule forbids `expect` in pages/ and components/.
 */
export abstract class BasePage {
  /** Path relative to baseURL, e.g. '/#/login'. */
  abstract readonly path: string;

  constructor(readonly page: Page) {}

  /** Navigates to the page and waits until it can be used. */
  async open(): Promise<this> {
    await this.visit();
    await this.ready();
    return this;
  }

  /** Navigates without waiting for the page to render, for tests that expect it to be refused. */
  async visit(): Promise<void> {
    await this.page.goto(this.path);
  }

  /** Waits for the locator that proves the page rendered. Pages override this. */
  async ready(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
  }
}

/** A part of a page (header, dialog, form) scoped to its root locator. */
export abstract class BaseComponent {
  constructor(readonly root: Locator) {}

  protected get page(): Page {
    return this.root.page();
  }
}
