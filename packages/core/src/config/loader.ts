import { z } from 'zod';
import { loadTarget } from '../target/registry';
import type { TargetPack } from '../target/contract';
import { compact, deepFreeze, deepMerge, type DeepPartial, type PlainObject } from '../util/objects';
import { readDotEnv } from '../util/dotenv';
import { fromRoot } from '../util/files';
import { CORE_DEFAULTS, PROFILES } from './profiles';
import { ConfigSchema, ProfileNameSchema, versionFromTag, type Config, type ConfigInput, type Sut } from './schema';

export type ConfigOverrides = DeepPartial<ConfigInput>;

export interface LoadConfigOptions {
  /** Environment to read SG_* variables from. Defaults to process.env plus the repository .env file. */
  env?: NodeJS.ProcessEnv;
  /** Command-line flags for one run: the highest-precedence layer. */
  overrides?: ConfigOverrides;
}

export class ConfigError extends Error {
  override readonly name = 'ConfigError';
}

let cached: Config | undefined;

/**
 * Resolves the configuration once, from five layers (later wins):
 * core defaults → target manifest → profile → SG_* environment → command-line overrides.
 * The result is validated by Zod and frozen; a bad setting stops the run before the first test.
 */
export function loadConfig(options: LoadConfigOptions = {}): Config {
  const shared = options.env === undefined && options.overrides === undefined;
  if (shared && cached) return cached;

  if (options.env === undefined) loadDotEnv(fromRoot('.env'));
  const env = options.env ?? process.env;
  const overrides = options.overrides ?? {};

  const targetId = overrides.target ?? env.SG_TARGET ?? CORE_DEFAULTS.target;
  const profile = parseProfile(overrides.profile ?? env.SG_PROFILE ?? (env.CI ? 'ci' : CORE_DEFAULTS.profile));
  const target = loadTarget(targetId);

  const raw = withSutVersion(
    deepMerge(
      { ...CORE_DEFAULTS, target: targetId, profile, runId: createRunId(profile, env) },
      fromTarget(target),
      PROFILES[profile],
      fromEnv(env),
      overrides as PlainObject,
    ),
  );

  const parsed = ConfigSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ConfigError(`Invalid ShopGuard configuration:\n${z.prettifyError(parsed.error)}`);
  }

  const config = deepFreeze(parsed.data);
  if (shared) {
    cached = config;
    // Playwright workers inherit the environment, so every process of this run shares one run id.
    process.env.SG_RUN_ID = config.runId;
  }
  return config;
}

function fromTarget(target: TargetPack): PlainObject {
  const { image, tag, version, digest, healthPath } = target.sut;
  return { baseURL: target.baseURL, sut: { image, tag, version, digest, healthPath } };
}

function fromEnv(env: NodeJS.ProcessEnv): PlainObject | undefined {
  return compact({
    runId: env.SG_RUN_ID,
    baseURL: env.SG_BASE_URL,
    devices: list(env.SG_DEVICES),
    reporters: list(env.SG_REPORTERS),
    heavyToolHosts: list(env.SG_HEAVY_TOOL_HOSTS),
    checkVersion: bool(env.SG_CHECK_VERSION),
    // A tag override names another release, so the version follows it unless SG_SUT_VERSION says otherwise.
    sut: {
      tag: env.SG_SUT_TAG,
      version: env.SG_SUT_VERSION || (env.SG_SUT_TAG ? versionFromTag(env.SG_SUT_TAG) : undefined),
      digest: env.SG_SUT_DIGEST,
    },
    execution: { workers: workers(env.SG_WORKERS), retries: int(env.SG_RETRIES) },
    secrets: {
      adminPassword: env.SG_ADMIN_PASSWORD,
      qaseToken: env.SG_QASE_TOKEN || undefined,
    },
  });
}

/** A pin without an explicit version stands for the version its tag names. */
function withSutVersion(raw: PlainObject): PlainObject {
  const sut = raw.sut as Partial<Sut> | undefined;
  if (!sut?.tag || sut.version) return raw;
  return { ...raw, sut: { ...sut, version: versionFromTag(sut.tag) } };
}

function parseProfile(value: string): Config['profile'] {
  const parsed = ProfileNameSchema.safeParse(value);
  if (!parsed.success) throw new ConfigError(`Unknown profile "${value}". Use one of: local, ci, nightly.`);
  return parsed.data;
}

/** Run ids look like 20261207-210005-nightly-412: sortable, readable and safe inside e-mail addresses. */
export function createRunId(profile: string, env: NodeJS.ProcessEnv = process.env, now = new Date()): string {
  const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
  const suffix = env.GITHUB_RUN_NUMBER ?? Math.random().toString(36).slice(2, 6);
  return `${stamp}-${profile}-${suffix}`;
}

/** Reads KEY=value pairs from a .env file without overriding variables that are already set. */
function loadDotEnv(file: string): void {
  for (const [key, value] of Object.entries(readDotEnv(file))) process.env[key] ??= value;
}

const list = (value?: string): string[] | undefined =>
  value
    ?.split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const int = (value?: string): number | undefined => (value === undefined || value === '' ? undefined : Number(value));

const workers = (value?: string): number | string | undefined =>
  value === undefined || value === '' ? undefined : value.endsWith('%') ? value : Number(value);

function bool(value?: string): boolean | undefined {
  if (value === undefined || value === '') return undefined;
  if (/^(1|true|yes|on)$/i.test(value)) return true;
  if (/^(0|false|no|off)$/i.test(value)) return false;
  throw new ConfigError(`Expected a boolean but got "${value}"`);
}
