# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: targets/juice-shop/tests/e2e/account.spec.ts >> Account journeys >> a customer whose e-mail contains '+' can reset a forgotten password
- Location: targets/juice-shop/tests/e2e/account.spec.ts:113:3

# Error details

```
Error: expect(locator).toBeEnabled() failed

Locator:  getByRole('textbox', { name: 'Field for the answer to the security question' })
Expected: enabled
Received: disabled
Timeout:  10000ms

Call log:
  - Expect "toBeEnabled" getByRole('textbox', { name: 'Field for the answer to the security question' }) with timeout 10000ms
  - waiting for getByRole('textbox', { name: 'Field for the answer to the security question' })
    23 × locator resolved to <input disabled matinput="" required="" type="password" id="securityAnswer" aria-required="true" _ngcontent-ng-c2896569364="" aria-label="Field for the answer to the security question" class="mat-mdc-input-element mat-mdc-form-field-input-control mdc-text-field__input ng-untouched ng-pristine cdk-text-field-autofill-monitored"/>
       - unexpected value "disabled"

```

```yaml
- textbox "Field for the answer to the security question" [disabled]
```

# Test source

```ts
  24  | 
  25  |       const menu = await shop.header.openAccountMenu();
  26  |       await expect(menu.profile).toContainText(email);
  27  |     },
  28  |   );
  29  | 
  30  |   test(
  31  |     'a customer logs in, sees their account and logs out',
  32  |     meta({ story: 'US-02', tags: ['@e2e', '@smoke'] }),
  33  |     async ({ shopAs, freshCustomer }) => {
  34  |       const customer = await freshCustomer();
  35  |       const shop = await shopAs('guest');
  36  |       await shop.login.open();
  37  | 
  38  |       await shop.login.signIn(customer.account.email, customer.account.password);
  39  |       await expect(shop.page).toHaveURL(/#\/search/);
  40  |       await expect((await shop.header.openAccountMenu()).profile).toContainText(customer.account.email);
  41  |       await shop.page.keyboard.press('Escape');
  42  |       await shop.header.signOut();
  43  | 
  44  |       await expect((await shop.header.openAccountMenu()).login).toBeVisible();
  45  |     },
  46  |   );
  47  | 
  48  |   test(
  49  |     'a wrong password shows an error and nobody is signed in',
  50  |     meta({ story: 'US-02', tags: ['@e2e', '@regression'] }),
  51  |     async ({ shopAs, freshCustomer }) => {
  52  |       const customer = await freshCustomer();
  53  |       const shop = await shopAs('guest');
  54  |       await shop.login.open();
  55  | 
  56  |       await shop.login.signIn(customer.account.email, 'not-the-password');
  57  | 
  58  |       await expect(shop.login.error).toHaveText('Invalid email or password.');
  59  |       await expect((await shop.header.openAccountMenu()).login).toBeVisible();
  60  |     },
  61  |   );
  62  | 
  63  |   test(
  64  |     'a customer changes their password in the account settings',
  65  |     meta({ story: 'US-04', tags: ['@e2e', '@regression'] }),
  66  |     async ({ shopAs, freshCustomer, api }) => {
  67  |       const customer = await freshCustomer();
  68  |       const shop = await shopAs(customer);
  69  |       const next = strongPassword();
  70  |       await shop.changePassword.open();
  71  | 
  72  |       await shop.changePassword.changePassword({ current: customer.account.password, next });
  73  | 
  74  |       await expect(shop.changePassword.confirmation).toHaveText('Your password was successfully changed.');
  75  |       const guest = await api('guest');
  76  |       await expect(guest.auth.login(customer.account.email, next)).resolves.toBeTruthy();
  77  |     },
  78  |   );
  79  | 
  80  |   test(
  81  |     'a wrong current password is refused in the account settings',
  82  |     meta({ story: 'US-04', tags: ['@e2e', '@regression'] }),
  83  |     async ({ shopAs, freshCustomer }) => {
  84  |       const customer = await freshCustomer();
  85  |       const shop = await shopAs(customer);
  86  |       await shop.changePassword.open();
  87  | 
  88  |       await shop.changePassword.changePassword({ current: 'not-my-password', next: strongPassword() });
  89  | 
  90  |       await expect(shop.changePassword.error).toHaveText('Current password is not correct.');
  91  |     },
  92  |   );
  93  | 
  94  |   test(
  95  |     'a customer resets a forgotten password with their security answer',
  96  |     meta({ story: 'US-05', tags: ['@e2e', '@regression'] }),
  97  |     async ({ shopAs, api }) => {
  98  |       const guest = await api('guest');
  99  |       // A plain address: the form cannot look up addresses containing '+' (see the next test).
  100 |       const registration = registrationFactory({ email: uniqueEmail('reset').replace('+', '-') });
  101 |       await guest.users.register(registration);
  102 |       const shop = await shopAs('guest');
  103 |       const next = strongPassword();
  104 |       await shop.forgotPassword.open();
  105 | 
  106 |       await shop.forgotPassword.resetPassword({ email: registration.email, answer: SECURITY_ANSWER, next });
  107 | 
  108 |       await expect(shop.forgotPassword.confirmation).toHaveText('Your password was successfully changed.');
  109 |       await expect(guest.auth.login(registration.email, next)).resolves.toBeTruthy();
  110 |     },
  111 |   );
  112 | 
  113 |   test(
  114 |     "a customer whose e-mail contains '+' can reset a forgotten password",
  115 |     meta({ story: 'US-05', tags: ['@e2e', '@regression'] }),
  116 |     async ({ shopAs, freshCustomer }) => {
  117 |       knownDefect(DEFECTS.resetPlusEmail);
  118 |       const customer = await freshCustomer();
  119 |       const shop = await shopAs('guest');
  120 |       await shop.forgotPassword.open();
  121 | 
  122 |       await shop.forgotPassword.email.fill(customer.account.email);
  123 | 
> 124 |       await expect(shop.forgotPassword.securityAnswer).toBeEnabled();
      |                                                        ^ Error: expect(locator).toBeEnabled() failed
  125 |     },
  126 |   );
  127 | });
  128 | 
```