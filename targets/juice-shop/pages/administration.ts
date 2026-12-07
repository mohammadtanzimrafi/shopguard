import { BasePage } from '@shopguard/core';
import { ErrorPage } from '../components/error-page';

export class AdministrationPage extends BasePage {
  readonly path = '/#/administration';
  readonly heading = this.page.getByRole('heading', { level: 1, name: 'Administration' });
  readonly registeredUsers = this.page.getByText('Registered Users', { exact: true });
  /** The app's error page, shown instead of the content to users without the admin role. */
  readonly accessDenied = new ErrorPage(this.page).root.getByText('You are not allowed to access this page!');

  /** Waits for either outcome: the admin view or the error page. */
  override async ready(): Promise<void> {
    await this.heading.or(this.accessDenied).waitFor();
  }
}
