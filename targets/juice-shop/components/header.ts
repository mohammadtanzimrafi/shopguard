import type { Locator, Page } from '@playwright/test';
import { BaseComponent } from '@shopguard/core';

/** The toolbar on every page: search, account menu, basket and language. */
export class Header extends BaseComponent {
  readonly searchButton = this.root.getByRole('button', { name: 'Open search' });
  readonly searchInput = this.root.locator('#searchQuery').getByRole('textbox');
  /** Wide screens only: below the md breakpoint the account entries move into the side navigation. */
  readonly accountButton = this.root.getByRole('button', { name: 'Show/hide account menu' });
  readonly sidenavButton = this.root.getByRole('button', { name: 'Open Sidenav' });
  readonly basketButton = this.root.getByRole('button', { name: 'Show the shopping cart' });
  /** The number on the basket button: the total quantity of all items. */
  readonly basketCount = this.basketButton.locator('.fa-layers-counter');
  readonly languageButton = this.root.getByRole('button', { name: 'Language selection menu' });

  constructor(page: Page) {
    super(page.locator('app-navbar'));
  }

  async search(query: string): Promise<void> {
    await this.searchButton.click();
    await this.searchInput.fill(query);
    await this.searchInput.press('Enter');
  }

  /** Opens the account entries: the account menu on wide screens, the side navigation on phone-sized ones. */
  async openAccountMenu(): Promise<AccountMenu> {
    await this.sidenavButton.waitFor();
    if (await this.accountButton.isVisible()) {
      await this.accountButton.click();
      return new AccountMenu(this.page.getByRole('menu'));
    }
    // Reuse a side navigation that is still open (Escape does not always close it). Material sets the
    // opened class as soon as it opens or starts closing, so a closing one is not mistaken for open.
    const sidenav = this.page.locator('mat-sidenav');
    if (!(await sidenav.and(this.page.locator('.mat-drawer-opened')).isVisible())) await this.sidenavButton.click();
    return new AccountMenu(sidenav);
  }

  async signOut(): Promise<void> {
    const menu = await this.openAccountMenu();
    await menu.logout.click();
  }

  /** Switches the shop language by its name in the language menu, e.g. 'Deutsch'. */
  async switchLanguage(name: string): Promise<void> {
    await this.languageButton.click();
    await this.page.getByRole('menu').getByRole('radio', { name, exact: true }).click();
  }
}

/** Account entries; menu items on wide screens and list items of the side navigation share their labels. */
export class AccountMenu extends BaseComponent {
  /** Shows the signed-in e-mail address; present only when signed in. */
  readonly profile: Locator = this.root.getByLabel('Go to user profile', { exact: true });
  readonly login = this.root.getByLabel('Go to login page', { exact: true });
  readonly logout = this.root.getByLabel('Logout', { exact: true });
}
