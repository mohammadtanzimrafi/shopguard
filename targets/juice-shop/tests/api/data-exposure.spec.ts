import { knownDefect, meta, strongPassword } from '@shopguard/core';
import { leakedSecrets, tokenPayload } from '../../data/secrets';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

test.describe('Data exposure API', () => {
  test(
    'user listings never include password hashes or secrets',
    meta({ story: 'US-30', tags: ['@api', '@security'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.deluxeTokens);
      const admin = await api('admin');

      const { data: users } = await admin.users.list();

      expect(users.flatMap((user) => leakedSecrets(user))).toEqual([]);
    },
  );

  test(
    'the signed-in user endpoint exposes no secrets',
    meta({ story: ['US-02', 'US-30'], tags: ['@api', '@security'] }),
    async ({ api }) => {
      const customer = await api('customer');

      const { user } = await customer.auth.whoami();

      expect(user.email).toBe(customer.account.email);
      expect(leakedSecrets(user)).toEqual([]);
    },
  );

  test(
    'the login token does not carry the password hash',
    meta({ story: 'US-30', tags: ['@api', '@security'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.tokenPasswordHash);
      const customer = await api('customer');
      const guest = await api('guest');

      const { authentication } = await guest.auth.login(customer.account.email, customer.account.password);

      expect(leakedSecrets(tokenPayload(authentication.token).data)).toEqual([]);
    },
  );

  test(
    'a password change does not return the password hash',
    meta({ story: ['US-04', 'US-30'], tags: ['@api', '@security'] }),
    async ({ freshCustomer }) => {
      knownDefect(DEFECTS.passwordChangeGet);
      const customer = await freshCustomer();

      const { user } = await customer.auth.changePassword({
        current: customer.account.password,
        next: strongPassword(),
      });

      expect(leakedSecrets(user)).toEqual([]);
    },
  );

  test(
    'the photo wall does not expose the users who posted',
    meta({ story: 'US-30', tags: ['@api', '@security'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.memoriesLeak);
      const guest = await api('guest');

      const { data: memories } = await guest.photoWall.memories();

      expect(memories.flatMap((memory) => leakedSecrets(memory.User))).toEqual([]);
    },
  );

  test(
    'the contact form CAPTCHA does not reveal its answer',
    meta({ story: 'US-30', tags: ['@api', '@security'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.captchaAnswer);
      const guest = await api('guest');

      const challenge = await guest.contact.captcha();

      expect(challenge).not.toHaveProperty('answer');
    },
  );
});
