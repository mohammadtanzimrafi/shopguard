import { accountEmail, cookieFor, strongPassword, type Account, type AuthStrategy } from '@shopguard/core';
import { AuthClient, UsersClient } from './api/clients';
import { SECURITY_ANSWER, SECURITY_QUESTION } from './data/factories';

/** Session cookie lifetime the Juice Shop frontend uses after login. */
const SESSION_HOURS = 8;

/**
 * API-first authentication: accounts are registered and signed in through the REST API, then the
 * browser gets the same state the Angular app writes after a UI login (token cookie and
 * localStorage, basket id in sessionStorage).
 */
export const juiceShopAuth: AuthStrategy = {
  async createAccount(role, ctx): Promise<Account> {
    const email = accountEmail(ctx.runId, ctx.workerIndex, ctx.sequence);
    const password = strongPassword();
    const user = await new UsersClient(ctx.request).register({
      email,
      password,
      securityQuestionId: SECURITY_QUESTION.id,
      securityAnswer: SECURITY_ANSWER,
    });
    return { role, email, password, id: user.id, data: { securityAnswer: SECURITY_ANSWER } };
  },

  async signIn(account, ctx) {
    const { authentication } = await new AuthClient(ctx.request).login(account.email, account.password);
    const { token, bid } = authentication;
    const origin = new URL(ctx.baseURL).origin;
    const tokenCookie = {
      ...cookieFor(ctx.baseURL, 'token', token),
      expires: Date.now() / 1000 + SESSION_HOURS * 3600,
    };
    return {
      headers: { Authorization: `Bearer ${token}` },
      storageState: {
        cookies: [tokenCookie],
        origins: [{ origin, localStorage: [{ name: 'token', value: token }] }],
      },
      // Storage state cannot carry sessionStorage, where the app keeps the basket id.
      initScript: `window.sessionStorage.setItem('bid', ${JSON.stringify(String(bid))});`,
      data: { basketId: bid, userId: account.id },
    };
  },
};
