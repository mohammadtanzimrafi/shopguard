import path from 'node:path';
import type { PlaywrightTestConfig } from '@playwright/test';
import { loadConfig } from '../config/loader';
import { loadTarget } from '../target/registry';
import { REPO_ROOT, fromRoot } from '../util/files';
import { buildProjects } from './projects';
import { buildReporters } from './reporters';

/** The whole Playwright configuration, derived from the validated ShopGuard config and the selected pack. */
export function createPlaywrightConfig(): PlaywrightTestConfig {
  const config = loadConfig();
  const target = loadTarget(config.target);

  return {
    testDir: REPO_ROOT,
    outputDir: fromRoot('test-results'),
    // Baselines live per target and project, generated only in the Playwright Linux image (R7).
    snapshotPathTemplate: `{testDir}/suites/generic/visual/baselines/${target.id}/{projectName}/{arg}{ext}`,
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    workers: config.execution.workers,
    retries: config.execution.retries,
    timeout: config.execution.timeoutMs,
    expect: {
      timeout: config.execution.expectTimeoutMs,
      toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled', caret: 'hide' },
    },
    globalSetup: path.join(__dirname, '../fixtures/global-setup.ts'),
    reporter: buildReporters(config),
    metadata: { target: target.id, targetVersion: config.sut.version, profile: config.profile, runId: config.runId },
    use: {
      baseURL: config.baseURL,
      trace: config.evidence.trace,
      video: config.evidence.video,
      screenshot: 'only-on-failure',
      locale: 'en-US',
      timezoneId: 'UTC',
      actionTimeout: 10_000,
      navigationTimeout: 30_000,
      testIdAttribute: target.ui?.testIdAttribute ?? 'data-testid',
    },
    projects: buildProjects(target.id, config.devices),
  };
}
