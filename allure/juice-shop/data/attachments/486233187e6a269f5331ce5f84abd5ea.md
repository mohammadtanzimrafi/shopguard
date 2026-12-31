# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: targets/juice-shop/tests/api/data-exposure.spec.ts >> Data exposure API >> the photo wall does not expose the users who posted
- Location: targets/juice-shop/tests/api/data-exposure.spec.ts:63:3

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  -  1
+ Received  + 18

- Array []
+ Array [
+   "password",
+   "deluxeToken",
+   "password",
+   "password",
+   "password",
+   "deluxeToken",
+   "password",
+   "deluxeToken",
+   "password",
+   "deluxeToken",
+   "password",
+   "deluxeToken",
+   "password",
+   "deluxeToken",
+   "password",
+   "password",
+ ]
```

# Test source

```ts
  1  | import { knownDefect, meta, strongPassword } from '@shopguard/core';
  2  | import { leakedSecrets, tokenPayload } from '../../data/secrets';
  3  | import { expect, test } from '../../fixtures';
  4  | import { DEFECTS } from '../../known-defects';
  5  | 
  6  | test.describe('Data exposure API', () => {
  7  |   test(
  8  |     'user listings never include password hashes or secrets',
  9  |     meta({ story: 'US-30', tags: ['@api', '@security'] }),
  10 |     async ({ api }) => {
  11 |       knownDefect(DEFECTS.deluxeTokens);
  12 |       const admin = await api('admin');
  13 | 
  14 |       const { data: users } = await admin.users.list();
  15 | 
  16 |       expect(users.flatMap((user) => leakedSecrets(user))).toEqual([]);
  17 |     },
  18 |   );
  19 | 
  20 |   test(
  21 |     'the signed-in user endpoint exposes no secrets',
  22 |     meta({ story: ['US-02', 'US-30'], tags: ['@api', '@security'] }),
  23 |     async ({ api }) => {
  24 |       const customer = await api('customer');
  25 | 
  26 |       const { user } = await customer.auth.whoami();
  27 | 
  28 |       expect(user.email).toBe(customer.account.email);
  29 |       expect(leakedSecrets(user)).toEqual([]);
  30 |     },
  31 |   );
  32 | 
  33 |   test(
  34 |     'the login token does not carry the password hash',
  35 |     meta({ story: 'US-30', tags: ['@api', '@security'] }),
  36 |     async ({ api }) => {
  37 |       knownDefect(DEFECTS.tokenPasswordHash);
  38 |       const customer = await api('customer');
  39 |       const guest = await api('guest');
  40 | 
  41 |       const { authentication } = await guest.auth.login(customer.account.email, customer.account.password);
  42 | 
  43 |       expect(leakedSecrets(tokenPayload(authentication.token).data)).toEqual([]);
  44 |     },
  45 |   );
  46 | 
  47 |   test(
  48 |     'a password change does not return the password hash',
  49 |     meta({ story: ['US-04', 'US-30'], tags: ['@api', '@security'] }),
  50 |     async ({ freshCustomer }) => {
  51 |       knownDefect(DEFECTS.passwordChangeGet);
  52 |       const customer = await freshCustomer();
  53 | 
  54 |       const { user } = await customer.auth.changePassword({
  55 |         current: customer.account.password,
  56 |         next: strongPassword(),
  57 |       });
  58 | 
  59 |       expect(leakedSecrets(user)).toEqual([]);
  60 |     },
  61 |   );
  62 | 
  63 |   test(
  64 |     'the photo wall does not expose the users who posted',
  65 |     meta({ story: 'US-30', tags: ['@api', '@security'] }),
  66 |     async ({ api }) => {
  67 |       knownDefect(DEFECTS.memoriesLeak);
  68 |       const guest = await api('guest');
  69 | 
  70 |       const { data: memories } = await guest.photoWall.memories();
  71 | 
> 72 |       expect(memories.flatMap((memory) => leakedSecrets(memory.User))).toEqual([]);
     |                                                                        ^ Error: expect(received).toEqual(expected) // deep equality
  73 |     },
  74 |   );
  75 | 
  76 |   test(
  77 |     'the contact form CAPTCHA does not reveal its answer',
  78 |     meta({ story: 'US-30', tags: ['@api', '@security'] }),
  79 |     async ({ api }) => {
  80 |       knownDefect(DEFECTS.captchaAnswer);
  81 |       const guest = await api('guest');
  82 | 
  83 |       const challenge = await guest.contact.captcha();
  84 | 
  85 |       expect(challenge).not.toHaveProperty('answer');
  86 |     },
  87 |   );
  88 | });
  89 | 
```