import { knownDefect, meta, strongPassword, uniqueEmail } from '@shopguard/core';
import { SECURITY_ANSWER, SECURITY_QUESTION, registrationFactory } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

test.describe('Account journeys', () => {
  test(
    'a visitor registers through the form and then logs in',
    meta({ story: ['US-01', 'US-02'], tags: ['@e2e', '@smoke'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');
      const email = uniqueEmail('ui-register');
      const password = strongPassword();
      await shop.register.open();

      await shop.register.register({
        email,
        password,
        securityQuestion: SECURITY_QUESTION.text,
        securityAnswer: SECURITY_ANSWER,
      });
      await expect(shop.page).toHaveURL(/#\/login$/);
      await shop.login.signIn(email, password);

      const menu = await shop.header.openAccountMenu();
      await expect(menu.profile).toContainText(email);
    },
  );

  test(
    'a customer logs in, sees their account and logs out',
    meta({ story: 'US-02', tags: ['@e2e', '@smoke'] }),
    async ({ shopAs, freshCustomer }) => {
      const customer = await freshCustomer();
      const shop = await shopAs('guest');
      await shop.login.open();

      await shop.login.signIn(customer.account.email, customer.account.password);
      await expect(shop.page).toHaveURL(/#\/search/);
      await expect((await shop.header.openAccountMenu()).profile).toContainText(customer.account.email);
      await shop.page.keyboard.press('Escape');
      await shop.header.signOut();

      await expect((await shop.header.openAccountMenu()).login).toBeVisible();
    },
  );

  test(
    'a wrong password shows an error and nobody is signed in',
    meta({ story: 'US-02', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, freshCustomer }) => {
      const customer = await freshCustomer();
      const shop = await shopAs('guest');
      await shop.login.open();

      await shop.login.signIn(customer.account.email, 'not-the-password');

      await expect(shop.login.error).toHaveText('Invalid email or password.');
      await expect((await shop.header.openAccountMenu()).login).toBeVisible();
    },
  );

  test(
    'a customer changes their password in the account settings',
    meta({ story: 'US-04', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, freshCustomer, api }) => {
      const customer = await freshCustomer();
      const shop = await shopAs(customer);
      const next = strongPassword();
      await shop.changePassword.open();

      await shop.changePassword.changePassword({ current: customer.account.password, next });

      await expect(shop.changePassword.confirmation).toHaveText('Your password was successfully changed.');
      const guest = await api('guest');
      await expect(guest.auth.login(customer.account.email, next)).resolves.toBeTruthy();
    },
  );

  test(
    'a wrong current password is refused in the account settings',
    meta({ story: 'US-04', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, freshCustomer }) => {
      const customer = await freshCustomer();
      const shop = await shopAs(customer);
      await shop.changePassword.open();

      await shop.changePassword.changePassword({ current: 'not-my-password', next: strongPassword() });

      await expect(shop.changePassword.error).toHaveText('Current password is not correct.');
    },
  );

  test(
    'a customer resets a forgotten password with their security answer',
    meta({ story: 'US-05', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, api }) => {
      const guest = await api('guest');
      // A plain address: the form cannot look up addresses containing '+' (see the next test).
      const registration = registrationFactory({ email: uniqueEmail('reset').replace('+', '-') });
      await guest.users.register(registration);
      const shop = await shopAs('guest');
      const next = strongPassword();
      await shop.forgotPassword.open();

      await shop.forgotPassword.resetPassword({ email: registration.email, answer: SECURITY_ANSWER, next });

      await expect(shop.forgotPassword.confirmation).toHaveText('Your password was successfully changed.');
      await expect(guest.auth.login(registration.email, next)).resolves.toBeTruthy();
    },
  );

  test(
    "a customer whose e-mail contains '+' can reset a forgotten password",
    meta({ story: 'US-05', tags: ['@e2e', '@regression'] }),
    async ({ shopAs, freshCustomer }) => {
      knownDefect(DEFECTS.resetPlusEmail);
      const customer = await freshCustomer();
      const shop = await shopAs('guest');
      await shop.forgotPassword.open();

      await shop.forgotPassword.email.fill(customer.account.email);

      await expect(shop.forgotPassword.securityAnswer).toBeEnabled();
    },
  );
});
