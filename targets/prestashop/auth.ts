import { chromium, request as http, type APIRequestContext, type APIResponse } from '@playwright/test';
import { accountEmail, type Account, type AuthStrategy, type StorageState } from '@shopguard/core';
import { customerFactory } from './data/factories';
import { formError, submitForm } from './forms';

/** Back-office folder set by PS_FOLDER_ADMIN in docker/compose.prestashop.yml. */
export const BACK_OFFICE_PATH = '/admin-sg/';

/**
 * PrestaShop has no customer API (its webservice is off by default), so customers register and sign
 * in through the theme's HTML forms over HTTP, and the browser gets the resulting session cookie.
 * Sessions are cookies, so each sign-in uses its own request context: the caller's context is shared
 * between personas and must not end up holding one customer's cookie.
 */
export const prestaShopAuth: AuthStrategy = {
  async createAccount(role, ctx): Promise<Account> {
    const customer = customerFactory({ email: accountEmail(ctx.runId, ctx.workerIndex, ctx.sequence) });
    await withCookieJar(ctx.baseURL, async (api) => {
      const response = await submitForm(api, '/registration', 'customer-form', {
        firstname: customer.firstName,
        lastname: customer.lastName,
        email: customer.email,
        password: customer.password,
        // Consent boxes that the default modules (ps_dataprivacy, psgdpr) make mandatory.
        customer_privacy: '1',
        psgdpr: '1',
      });
      await expectRedirect(response, `registration of ${customer.email}`);
    });
    const { firstName, lastName, email, password } = customer;
    return { role, email, password, data: { firstName, lastName } };
  },

  async signIn(account, ctx) {
    const storageState =
      account.role === 'admin'
        ? await signInBackOffice(account, ctx.baseURL)
        : await signInFrontOffice(account, ctx.baseURL);
    return { headers: {}, storageState };
  },
};

async function signInFrontOffice(account: Account, baseURL: string): Promise<StorageState> {
  return withCookieJar(baseURL, async (api) => {
    const response = await submitForm(api, '/login', 'login-form', {
      email: account.email,
      password: account.password,
    });
    await expectRedirect(response, `sign-in of ${account.email}`);
    return api.storageState();
  });
}

/**
 * The back office has no API sign-in, so the employee signs in through its login page (the UI
 * fallback of the contract). Pressing Enter in the password field avoids depending on button labels,
 * which differ between the legacy and the Symfony login page.
 */
async function signInBackOffice(account: Account, baseURL: string): Promise<StorageState> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL });
    await page.goto(BACK_OFFICE_PATH);
    await page.locator('input[name="email"], input[type="email"]').first().fill(account.email);
    const password = page.locator('input[type="password"]').first();
    await password.fill(account.password);
    await password.press('Enter');
    await page.waitForURL((url) => !/login/i.test(url.href));
    return await page.context().storageState();
  } finally {
    await browser.close();
  }
}

async function withCookieJar<T>(baseURL: string, use: (api: APIRequestContext) => Promise<T>): Promise<T> {
  const api = await http.newContext({ baseURL });
  try {
    return await use(api);
  } finally {
    await api.dispose();
  }
}

/** The theme redirects after a successful submission and re-renders the form with errors otherwise. */
async function expectRedirect(response: APIResponse, action: string): Promise<void> {
  if (response.status() >= 300 && response.status() < 400) return;
  throw new Error(`PrestaShop ${action} failed (HTTP ${response.status()}): ${formError(await response.text())}`);
}
