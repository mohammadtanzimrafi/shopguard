import { defineConfig } from '@playwright/test';
import { createPlaywrightConfig } from '@shopguard/core';

/**
 * Projects, reporters, retries and evidence come from the validated ShopGuard config:
 * SG_TARGET picks the target pack, SG_PROFILE the run profile (see packages/core/src/config).
 */
export default defineConfig(createPlaywrightConfig());
