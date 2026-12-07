import { test as base, type APIRequestContext, type Page } from '@playwright/test';
import { loadConfig } from '../config/loader';
import type { Config } from '../config/schema';
import type { Persona, RoleSession, TargetPack } from '../target/contract';
import { loadTarget } from '../target/registry';
import { CleanupRegistry } from './cleanup';
import { captureConsole, closeWithEvidence, type OpenedContext } from './evidence';
import { SessionPool } from './sessions';

export interface ShopGuardWorkerFixtures {
  /** The frozen run configuration. */
  config: Config;
  /** The target pack selected by SG_TARGET. */
  target: TargetPack;
  /** Lazily signed-in personas, one account each per worker. */
  sessions: SessionPool;
}

export interface ShopGuardTestFixtures {
  /** Undo actions for created records; runs after the test while API contexts are still open. */
  cleanup: CleanupRegistry;
  /** An API request context authenticated as the persona. Disposed after the test. */
  apiAs: (persona: Persona) => Promise<APIRequestContext>;
  /** A page in a fresh browser context signed in as the persona, or as an ad-hoc session. Closed after the test. */
  pageAs: (who: Persona | RoleSession) => Promise<Page>;
  guestPage: Page;
  customerPage: Page;
  adminPage: Page;
}

export const test = base.extend<ShopGuardTestFixtures, ShopGuardWorkerFixtures>({
  config: [async ({}, use) => use(loadConfig()), { scope: 'worker' }],

  target: [async ({ config }, use) => use(loadTarget(config.target)), { scope: 'worker' }],

  sessions: [
    async ({ config, target, playwright }, use, workerInfo) => {
      const request = await playwright.request.newContext({ baseURL: config.baseURL });
      await use(new SessionPool({ config, target, request, workerIndex: workerInfo.workerIndex }));
      await request.dispose();
    },
    { scope: 'worker' },
  ],

  apiAs: async ({ playwright, config, sessions }, use) => {
    const opened: APIRequestContext[] = [];
    await use(async (persona) => {
      const session = await sessions.get(persona);
      const context = await playwright.request.newContext({
        baseURL: config.baseURL,
        extraHTTPHeaders: session.headers,
        storageState: session.storageState,
      });
      opened.push(context);
      return context;
    });
    await Promise.all(opened.map((context) => context.dispose()));
  },

  pageAs: async ({ browser, config, sessions }, use, testInfo) => {
    const opened: OpenedContext[] = [];
    await use(async (who) => {
      const session = typeof who === 'string' ? await sessions.get(who) : who;
      const label = `${session.persona}-${opened.length + 1}`;
      const harPath = config.evidence.har ? testInfo.outputPath(`${label}.har`) : undefined;
      // Contexts created here inherit the project's `use` options (device, baseURL, tracing).
      const context = await browser.newContext({
        storageState: session.storageState,
        ...(harPath && { recordHar: { path: harPath, content: 'omit' } }),
      });
      if (session.initScript) await context.addInitScript(session.initScript);
      opened.push({ label, context, harPath, console: captureConsole(context) });
      return context.newPage();
    });
    await closeWithEvidence(opened, testInfo);
  },

  // Depends on apiAs and pageAs so it is torn down first, while their contexts are still open.
  cleanup: async ({ apiAs, pageAs }, use, testInfo) => {
    void apiAs;
    void pageAs;
    const registry = new CleanupRegistry();
    await use(registry);
    for (const failure of await registry.run()) {
      testInfo.annotations.push({ type: 'cleanup-failed', description: failure });
    }
  },

  guestPage: async ({ pageAs }, use) => use(await pageAs('guest')),
  customerPage: async ({ pageAs }, use) => use(await pageAs('customer')),
  adminPage: async ({ pageAs }, use) => use(await pageAs('admin')),
});

export { expect } from '@playwright/test';
