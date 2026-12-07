import { defineConfig } from '@playwright/test';
import { MERGE_REPORTERS } from '@shopguard/core';

/**
 * Used only by `playwright merge-reports` in CI: folds shard blob reports into one HTML report,
 * one JSON report and one functional summary, so shard count can change without touching reporting.
 */
export default defineConfig({
  testDir: '.',
  reporter: [...MERGE_REPORTERS],
});
