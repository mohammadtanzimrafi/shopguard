# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: targets/juice-shop/tests/api/registration.spec.ts >> Registration API >> registration cannot choose the account role
- Location: targets/juice-shop/tests/api/registration.spec.ts:89:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "customer"
Received: "admin"
```

# Test source

```ts
  1   | import { expectApiError, knownDefect, meta, uniqueEmail } from '@shopguard/core';
  2   | import { registrationFactory } from '../../data/factories';
  3   | import { expect, test } from '../../fixtures';
  4   | import { DEFECTS } from '../../known-defects';
  5   | 
  6   | test.describe('Registration API', () => {
  7   |   test(
  8   |     'a new account is created as an active customer who can sign in',
  9   |     meta({ story: 'US-01', tags: ['@api', '@smoke'] }),
  10  |     async ({ api }) => {
  11  |       const guest = await api('guest');
  12  |       const registration = registrationFactory();
  13  | 
  14  |       const user = await guest.users.register(registration);
  15  | 
  16  |       expect(user).toMatchObject({ email: registration.email, role: 'customer', isActive: true });
  17  |       await expect(guest.auth.login(registration.email, registration.password)).resolves.toBeTruthy();
  18  |     },
  19  |   );
  20  | 
  21  |   test(
  22  |     'an e-mail address can be registered only once',
  23  |     meta({ story: 'US-01', tags: ['@api', '@regression'] }),
  24  |     async ({ api }) => {
  25  |       const guest = await api('guest');
  26  |       const registration = registrationFactory();
  27  |       await guest.users.register(registration);
  28  | 
  29  |       const error = await expectApiError(guest.users.register(registration), 400);
  30  | 
  31  |       expect(JSON.stringify(error.body)).toContain('email must be unique');
  32  |     },
  33  |   );
  34  | 
  35  |   test(
  36  |     'an empty e-mail address is rejected',
  37  |     meta({ story: 'US-03', tags: ['@api', '@regression'] }),
  38  |     async ({ api }) => {
  39  |       const guest = await api('guest');
  40  | 
  41  |       await expectApiError(
  42  |         guest.users.create({ email: '', password: 'Sg-valid!Aa9', passwordRepeat: 'Sg-valid!Aa9' }),
  43  |         400,
  44  |       );
  45  |     },
  46  |   );
  47  | 
  48  |   test(
  49  |     'an invalid e-mail address is rejected',
  50  |     meta({ story: 'US-03', tags: ['@api', '@regression'] }),
  51  |     async ({ api }) => {
  52  |       knownDefect(DEFECTS.registrationValidation);
  53  |       const guest = await api('guest');
  54  |       const { password } = registrationFactory();
  55  | 
  56  |       await expectApiError(
  57  |         guest.users.create({ email: uniqueEmail('invalid').replace('@', '-at-'), password, passwordRepeat: password }),
  58  |         400,
  59  |       );
  60  |     },
  61  |   );
  62  | 
  63  |   test(
  64  |     'a password shorter than 5 characters is rejected',
  65  |     meta({ story: 'US-03', tags: ['@api', '@regression'] }),
  66  |     async ({ api }) => {
  67  |       knownDefect(DEFECTS.registrationValidation);
  68  |       const guest = await api('guest');
  69  | 
  70  |       await expectApiError(
  71  |         guest.users.create({ email: uniqueEmail('short-pw'), password: 'ab', passwordRepeat: 'ab' }),
  72  |         400,
  73  |       );
  74  |     },
  75  |   );
  76  | 
  77  |   test(
  78  |     'a password repeat that does not match is rejected',
  79  |     meta({ story: 'US-03', tags: ['@api', '@regression'] }),
  80  |     async ({ api }) => {
  81  |       knownDefect(DEFECTS.registrationValidation);
  82  |       const guest = await api('guest');
  83  |       const { email, password } = registrationFactory();
  84  | 
  85  |       await expectApiError(guest.users.create({ email, password, passwordRepeat: `${password}-different` }), 400);
  86  |     },
  87  |   );
  88  | 
  89  |   test(
  90  |     'registration cannot choose the account role',
  91  |     meta({ story: ['US-01', 'US-29'], tags: ['@api', '@security'] }),
  92  |     async ({ api }) => {
  93  |       knownDefect(DEFECTS.roleAssignment);
  94  |       const guest = await api('guest');
  95  |       const { email, password } = registrationFactory();
  96  | 
  97  |       const { data: user } = await guest.users.create({ email, password, passwordRepeat: password, role: 'admin' });
  98  | 
> 99  |       expect(user.role).toBe('customer');
      |                         ^ Error: expect(received).toBe(expected) // Object.is equality
  100 |     },
  101 |   );
  102 | });
  103 | 
```