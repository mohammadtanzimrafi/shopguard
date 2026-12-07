import { expectApiError, knownDefect, meta, strongPassword } from '@shopguard/core';
import { SECURITY_QUESTION, registrationFactory } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

test.describe('Authentication API', () => {
  test(
    'a customer signs in and receives a token and basket id',
    meta({ story: 'US-02', tags: ['@api', '@smoke'] }),
    async ({ api }) => {
      const customer = await api('customer');
      const guest = await api('guest');

      const { authentication } = await guest.auth.login(customer.account.email, customer.account.password);

      expect(authentication.umail).toBe(customer.account.email);
      expect(authentication.bid).toBe(customer.basketId);
    },
  );

  test('a wrong password is rejected', meta({ story: 'US-02', tags: ['@api', '@regression'] }), async ({ api }) => {
    const customer = await api('customer');
    const guest = await api('guest');

    await expectApiError(guest.auth.login(customer.account.email, 'wrong-password'), 401);
  });

  test('an unknown e-mail is rejected', meta({ story: 'US-02', tags: ['@api', '@regression'] }), async ({ api }) => {
    const guest = await api('guest');

    await expectApiError(guest.auth.login('nobody@shopguard.test', strongPassword()), 401);
  });

  test(
    'after a password change only the new password works',
    meta({ story: 'US-04', tags: ['@api', '@regression'] }),
    async ({ api, freshCustomer }) => {
      const customer = await freshCustomer();
      const guest = await api('guest');
      const next = strongPassword();

      await customer.auth.changePassword({ current: customer.account.password, next });

      await expect(guest.auth.login(customer.account.email, next)).resolves.toBeTruthy();
      await expectApiError(guest.auth.login(customer.account.email, customer.account.password), 401);
    },
  );

  test(
    'a password change needs the correct current password',
    meta({ story: 'US-04', tags: ['@api', '@regression'] }),
    async ({ freshCustomer }) => {
      const customer = await freshCustomer();

      await expectApiError(customer.auth.changePassword({ current: 'not-my-password', next: strongPassword() }), 401);
    },
  );

  test(
    'a password change needs a matching repeat',
    meta({ story: 'US-04', tags: ['@api', '@regression'] }),
    async ({ freshCustomer }) => {
      const customer = await freshCustomer();
      const change = { current: customer.account.password, next: strongPassword(), repeat: strongPassword() };

      await expectApiError(customer.auth.changePassword(change), 401);
    },
  );

  test(
    'a password change without the current password is refused',
    meta({ story: ['US-04', 'US-30'], tags: ['@api', '@security'] }),
    async ({ freshCustomer }) => {
      knownDefect(DEFECTS.passwordChangeNoCurrent);
      const customer = await freshCustomer();

      await expectApiError(customer.auth.changePassword({ next: strongPassword() }), [400, 401, 403]);
    },
  );

  test(
    'the security question of an account can be looked up',
    meta({ story: 'US-05', tags: ['@api', '@regression'] }),
    async ({ api, freshCustomer }) => {
      const customer = await freshCustomer();
      const guest = await api('guest');

      const { question } = await guest.auth.securityQuestionFor(customer.account.email);

      expect(question?.question).toBe(SECURITY_QUESTION.text);
    },
  );

  test(
    'the correct security answer resets the password',
    meta({ story: 'US-05', tags: ['@api', '@regression'] }),
    async ({ api, freshCustomer }) => {
      const customer = await freshCustomer();
      const guest = await api('guest');
      const next = strongPassword();
      const answer = String(customer.account.data?.securityAnswer);

      await guest.auth.resetPassword({ email: customer.account.email, answer, next });

      await expect(guest.auth.login(customer.account.email, next)).resolves.toBeTruthy();
    },
  );

  test(
    'a wrong security answer does not reset the password',
    meta({ story: 'US-05', tags: ['@api', '@regression'] }),
    async ({ api, freshCustomer }) => {
      const customer = await freshCustomer();
      const guest = await api('guest');

      await expectApiError(
        guest.auth.resetPassword({ email: customer.account.email, answer: 'wrong', next: strongPassword() }),
        401,
      );
      await expect(guest.auth.login(customer.account.email, customer.account.password)).resolves.toBeTruthy();
    },
  );

  test(
    "a guest cannot set the security answer of someone else's account",
    meta({ story: 'US-05', tags: ['@api', '@security'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.securityAnswerTakeover);
      const guest = await api('guest');
      // An account created through the API alone has no security answer yet.
      const { email, password } = registrationFactory();
      const { data: user } = await guest.users.create({ email, password, passwordRepeat: password });

      const takeover = guest.users.setSecurityAnswer({
        UserId: user.id,
        SecurityQuestionId: SECURITY_QUESTION.id,
        answer: 'chosen-by-a-guest',
      });

      await expectApiError(takeover, [401, 403]);
    },
  );
});
