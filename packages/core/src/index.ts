// Public API of @shopguard/core: what target packs, suites and tools build on. The core knows no app:
// nothing here imports a target or a suite. Internals (profile tables, the project and reporter wiring
// behind createPlaywrightConfig, fixture plumbing) stay unexported.

export { ConfigError, loadConfig, type ConfigOverrides, type LoadConfigOptions } from './config/loader';
export { type DeviceName } from './config/devices';
export { type Config, type ProfileName, type ReporterName, type Sut, type SutPin } from './config/schema';

export {
  TARGET_CONTRACT_VERSION,
  defineTarget,
  type Account,
  type AuthContext,
  type AuthStrategy,
  type Capabilities,
  type KnownDefect,
  type PageSpec,
  type PageSuite,
  type Persona,
  type RoleName,
  type RoleSession,
  type RoleSpec,
  type Severity,
  type SignedInSession,
  type StorageState,
  type TargetPack,
} from './target/contract';
export { TargetError, listTargets, loadTarget } from './target/registry';
export {
  currentTarget,
  findKnownDefect,
  hasCapability,
  pagesFor,
  requireCapability,
  type Capability,
} from './target/capabilities';

export { expect, test, type ShopGuardTestFixtures, type ShopGuardWorkerFixtures } from './fixtures/test';
export { baseStorageState, createRoleSession } from './fixtures/sessions';
export { cookieFor, mergeStorageStates } from './fixtures/storage';
export { knownDefect, meta, TAGS, type StoryId, type Tag, type TestMeta } from './fixtures/meta';

export { ApiClient, ApiError, expectApiError, type HttpMethod, type RequestOptions } from './http/api-client';
export { SchemaMismatchError, expectSchema } from './http/expect-schema';
export { UnhealthyError, joinUrl, waitForHealthy } from './http/health';

export { BaseComponent, BasePage } from './ui/base-page';
export { tabTo } from './ui/keyboard';

export { defineFactory, faker, type Factory } from './data/factory';
export { accountEmail, strongPassword, uniqueEmail, uniqueSuffix } from './data/identity';

export { UnsafeHostError, assertAllowedHost } from './safety/host-allow-list';

export {
  FunctionalReportSchema,
  flakyMarkdown,
  summarizeFunctional,
  type FunctionalReport,
  type FunctionalSummary,
  type TestRecord,
} from './reporting/functional';
export { RunSummarySchema, type RunSummary } from './reporting/run-summary';
export { A11yReportSchema, type A11yFinding, type A11yReport } from './reporting/a11y-report';
export { escapeTableCell } from './reporting/markdown';

export { GENERIC_A11Y_DIR, PROJECTS, VISUAL_PROJECT_PREFIX } from './runner/projects';
export { MERGE_REPORTERS, SUMMARY_REPORTER } from './runner/reporters';
export { createPlaywrightConfig } from './runner/playwright';

export { REPO_ROOT, errorMessage, fromRoot, readJsonSync, writeJson } from './util/files';
export { readDotEnv } from './util/dotenv';
