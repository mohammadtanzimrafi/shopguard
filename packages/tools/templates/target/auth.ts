import type { AuthStrategy } from '@shopguard/core';

const PACK = '__TARGET_NAME__ (targets/__TARGET_ID__)';

const unsupported = (step: string) => new Error(`${PACK} cannot ${step} yet: implement it in auth.ts.`);

/**
 * How ShopGuard creates and signs in customers of the app. Prefer the app's API; fall back to the
 * login form and its storage state. Guest-only suites (generic smoke, links, a11y, visual) run without it.
 * See docs/adding-a-target.md.
 */
export const auth: AuthStrategy = {
  async createAccount() {
    throw unsupported('create customer accounts');
  },
  async signIn() {
    throw unsupported('sign accounts in');
  },
};
