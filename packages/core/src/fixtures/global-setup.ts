import { request as playwrightRequest, type APIRequestContext } from '@playwright/test';
import { loadConfig } from '../config/loader';
import type { Config } from '../config/schema';
import type { TargetPack } from '../target/contract';
import { joinUrl, waitForHealthy } from '../http/health';
import { loadTarget } from '../target/registry';
import { errorMessage } from '../util/files';
import { prepareAdminSession } from './sessions';

const HEALTH_TIMEOUT_MS = 120_000;

/**
 * Runs once before any test: waits for the app, stops the run if the running version differs
 * from the pin, and signs in the seeded admin for every worker to share.
 */
export default async function globalSetup(): Promise<void> {
  const config = loadConfig();
  const target = loadTarget(config.target);
  const request = await playwrightRequest.newContext({ baseURL: config.baseURL });
  try {
    await waitForApp(joinUrl(config.baseURL, target.sut.healthPath));
    await verifyVersion(request, config, target);
    await prepareAdminSession({ config, target, request });
  } finally {
    await request.dispose();
  }
}

async function waitForApp(healthUrl: string): Promise<void> {
  try {
    await waitForHealthy(healthUrl, HEALTH_TIMEOUT_MS, 1_000);
  } catch (error) {
    throw new Error(`${errorMessage(error)}. Start the stack with "npm run env:up" or set SG_BASE_URL.`, {
      cause: error,
    });
  }
}

async function verifyVersion(request: APIRequestContext, config: Config, target: TargetPack): Promise<void> {
  const running = await target.sut.versionProbe?.(request);
  if (running === undefined) {
    console.warn(`[shopguard] ${target.id} does not report its version; pin ${config.sut.version} not verified.`);
    return;
  }
  if (running === config.sut.version) return;
  const message = `${target.name} reports version ${running} but the pin is ${config.sut.version}.`;
  if (config.checkVersion) {
    throw new Error(`${message} Upgrade the pin through a Renovate PR, or set SG_CHECK_VERSION=false to explore.`);
  }
  console.warn(`[shopguard] ${message} Continuing because SG_CHECK_VERSION=false.`);
}
