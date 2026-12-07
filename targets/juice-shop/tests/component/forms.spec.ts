import { meta, strongPassword } from '@shopguard/core';
import { SECURITY_ANSWER, SECURITY_QUESTION } from '../../data/factories';
import { expect, test } from '../../fixtures';

// Client-side validation only: nothing here is submitted to the shop.
test.describe('Registration form validation', () => {
  const valid = {
    email: 'valid@shopguard.test',
    password: strongPassword(),
    securityQuestion: SECURITY_QUESTION.text,
    securityAnswer: SECURITY_ANSWER,
  };

  const cases = [
    {
      name: 'an invalid e-mail address',
      form: { ...valid, email: 'not-an-email' },
      message: 'Email address is not valid.',
    },
    {
      name: 'a password that is too short',
      form: { ...valid, password: 'abc', repeat: 'abc' },
      message: 'Password must be 5-40 characters long.',
    },
    {
      name: 'a repeat that does not match',
      form: { ...valid, repeat: `${valid.password}x` },
      message: 'Passwords do not match',
    },
  ];

  for (const { name, form, message } of cases) {
    test(`refuses ${name}`, meta({ story: 'US-01', tags: ['@component', '@regression'] }), async ({ shopAs }) => {
      const shop = await shopAs('guest');
      await shop.register.open();

      await shop.register.fill(form);
      await shop.register.email.focus();

      await expect(shop.register.errors.filter({ hasText: message })).toBeVisible();
      await expect(shop.register.submitButton).toBeDisabled();
    });
  }

  test('accepts a complete form', meta({ story: 'US-01', tags: ['@component', '@regression'] }), async ({ shopAs }) => {
    const shop = await shopAs('guest');
    await shop.register.open();

    await shop.register.fill(valid);

    await expect(shop.register.errors).toHaveCount(0);
    await expect(shop.register.submitButton).toBeEnabled();
  });
});

test.describe('Login form validation', () => {
  test(
    'enables the login button only when both fields are filled',
    meta({ story: 'US-02', tags: ['@component', '@regression'] }),
    async ({ shopAs }) => {
      const shop = await shopAs('guest');
      await shop.login.open();
      await expect(shop.login.submitButton).toBeDisabled();

      await shop.login.email.fill('someone@shopguard.test');
      await expect(shop.login.submitButton).toBeDisabled();
      await shop.login.password.fill('anything');

      await expect(shop.login.submitButton).toBeEnabled();
    },
  );
});
