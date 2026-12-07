import { BasePage } from '@shopguard/core';

export class LoginPage extends BasePage {
  readonly path = '/#/login';
  readonly email = this.page.getByRole('textbox', { name: 'Text field for the login email' });
  readonly password = this.page.getByRole('textbox', { name: 'Text field for the login password' });
  readonly submitButton = this.page.getByRole('button', { name: 'Login', exact: true });
  readonly error = this.page.locator('app-login .error');

  override async ready(): Promise<void> {
    await this.email.waitFor();
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submitButton.click();
  }
}

export interface RegistrationForm {
  email: string;
  password: string;
  repeat?: string;
  securityQuestion: string;
  securityAnswer: string;
}

export class RegisterPage extends BasePage {
  readonly path = '/#/register';
  readonly email = this.page.getByRole('textbox', { name: 'Email address field' });
  readonly password = this.page.getByRole('textbox', { name: 'Field for the password' });
  readonly repeat = this.page.getByRole('textbox', { name: 'Field to confirm the password' });
  readonly securityQuestion = this.page.getByRole('combobox', { name: 'Selection list for the security question' });
  readonly securityAnswer = this.page.getByRole('textbox', { name: 'Field for the answer to the security question' });
  readonly submitButton = this.page.getByRole('button', { name: 'Button to complete the registration' });
  /** Inline validation messages under the fields. */
  readonly errors = this.page.locator('app-register mat-error');

  /** The question list loads asynchronously; the select only opens once it has options. */
  override async open(): Promise<this> {
    const questions = this.page.waitForResponse((response) => response.url().includes('/api/SecurityQuestions'));
    await this.page.goto(this.path);
    await questions;
    await this.ready();
    return this;
  }

  override async ready(): Promise<void> {
    await this.email.waitFor();
  }

  async chooseSecurityQuestion(question: string): Promise<void> {
    await this.securityQuestion.press('Space');
    await this.page.getByRole('option', { name: question, exact: true }).click();
  }

  async fill(form: RegistrationForm): Promise<void> {
    await this.email.fill(form.email);
    await this.password.fill(form.password);
    await this.repeat.fill(form.repeat ?? form.password);
    await this.chooseSecurityQuestion(form.securityQuestion);
    await this.securityAnswer.fill(form.securityAnswer);
  }

  /**
   * Submits a valid form and waits until the shop has stored the security answer, its last request.
   * Account creation slows down as accounts accumulate, so the page change alone can take seconds.
   */
  async register(form: RegistrationForm): Promise<void> {
    await this.fill(form);
    const stored = this.page.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().includes('/api/SecurityAnswers'),
    );
    await this.submitButton.click();
    await stored;
  }
}

export class ForgotPasswordPage extends BasePage {
  readonly path = '/#/forgot-password';
  readonly email = this.page.getByRole('textbox', { name: 'Email address field' });
  readonly securityAnswer = this.page.getByRole('textbox', { name: 'Field for the answer to the security question' });
  readonly newPassword = this.page.getByRole('textbox', { name: 'Field for New Password' });
  readonly repeat = this.page.getByRole('textbox', { name: 'Field to confirm the new password' });
  readonly submitButton = this.page.getByRole('button', { name: 'Button to confirm the changes' });
  readonly confirmation = this.page.locator('app-forgot-password .confirmation');
  readonly error = this.page.locator('app-forgot-password .error');

  override async ready(): Promise<void> {
    await this.email.waitFor();
  }

  async resetPassword(reset: { email: string; answer: string; next: string }): Promise<void> {
    await this.email.fill(reset.email);
    // The app looks up the security question when the e-mail field loses focus, then enables the rest.
    await this.email.blur();
    await this.securityAnswer.fill(reset.answer);
    await this.newPassword.fill(reset.next);
    await this.repeat.fill(reset.next);
    await this.submitButton.click();
  }
}

export class ChangePasswordPage extends BasePage {
  readonly path = '/#/privacy-security/change-password';
  readonly current = this.page.getByRole('textbox', { name: 'Field to enter the current password' });
  readonly next = this.page.getByRole('textbox', { name: 'Field for the new password' });
  readonly repeat = this.page.getByRole('textbox', { name: 'Field to repeat the new password' });
  readonly submitButton = this.page.getByRole('button', { name: 'Button to confirm the change' });
  readonly confirmation = this.page.locator('app-change-password .confirmation');
  readonly error = this.page.locator('app-change-password .error');

  override async ready(): Promise<void> {
    await this.current.waitFor();
  }

  async changePassword(change: { current: string; next: string; repeat?: string }): Promise<void> {
    await this.current.fill(change.current);
    await this.next.fill(change.next);
    await this.repeat.fill(change.repeat ?? change.next);
    await this.submitButton.click();
  }
}
