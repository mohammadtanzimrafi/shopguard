import { expectApiError, knownDefect, meta, uniqueEmail } from '@shopguard/core';
import { registrationFactory } from '../../data/factories';
import { expect, test } from '../../fixtures';
import { DEFECTS } from '../../known-defects';

test.describe('Registration API', () => {
  test(
    'a new account is created as an active customer who can sign in',
    meta({ story: 'US-01', tags: ['@api', '@smoke'] }),
    async ({ api }) => {
      const guest = await api('guest');
      const registration = registrationFactory();

      const user = await guest.users.register(registration);

      expect(user).toMatchObject({ email: registration.email, role: 'customer', isActive: true });
      await expect(guest.auth.login(registration.email, registration.password)).resolves.toBeTruthy();
    },
  );

  test(
    'an e-mail address can be registered only once',
    meta({ story: 'US-01', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      const guest = await api('guest');
      const registration = registrationFactory();
      await guest.users.register(registration);

      const error = await expectApiError(guest.users.register(registration), 400);

      expect(JSON.stringify(error.body)).toContain('email must be unique');
    },
  );

  test(
    'an empty e-mail address is rejected',
    meta({ story: 'US-03', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      const guest = await api('guest');

      await expectApiError(
        guest.users.create({ email: '', password: 'Sg-valid!Aa9', passwordRepeat: 'Sg-valid!Aa9' }),
        400,
      );
    },
  );

  test(
    'an invalid e-mail address is rejected',
    meta({ story: 'US-03', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.registrationValidation);
      const guest = await api('guest');
      const { password } = registrationFactory();

      await expectApiError(
        guest.users.create({ email: uniqueEmail('invalid').replace('@', '-at-'), password, passwordRepeat: password }),
        400,
      );
    },
  );

  test(
    'a password shorter than 5 characters is rejected',
    meta({ story: 'US-03', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.registrationValidation);
      const guest = await api('guest');

      await expectApiError(
        guest.users.create({ email: uniqueEmail('short-pw'), password: 'ab', passwordRepeat: 'ab' }),
        400,
      );
    },
  );

  test(
    'a password repeat that does not match is rejected',
    meta({ story: 'US-03', tags: ['@api', '@regression'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.registrationValidation);
      const guest = await api('guest');
      const { email, password } = registrationFactory();

      await expectApiError(guest.users.create({ email, password, passwordRepeat: `${password}-different` }), 400);
    },
  );

  test(
    'registration cannot choose the account role',
    meta({ story: ['US-01', 'US-29'], tags: ['@api', '@security'] }),
    async ({ api }) => {
      knownDefect(DEFECTS.roleAssignment);
      const guest = await api('guest');
      const { email, password } = registrationFactory();

      const { data: user } = await guest.users.create({ email, password, passwordRepeat: password, role: 'admin' });

      expect(user.role).toBe('customer');
    },
  );
});
