import { DEVICE_NAMES } from './devices';
import type { ConfigInput, ProfileName } from './schema';

/** Layer 1: core defaults that hold for every target and profile. */
export const CORE_DEFAULTS = {
  target: 'juice-shop',
  profile: 'local',
  devices: [...DEVICE_NAMES],
  heavyToolHosts: ['localhost', '127.0.0.1', 'sut'],
  checkVersion: true,
} satisfies Partial<ConfigInput>;

type ProfileSettings = Pick<ConfigInput, 'execution' | 'evidence' | 'reporters'>;

/** Layer 3: run profiles. Local favours fast feedback; CI and nightly favour evidence. */
export const PROFILES: Record<ProfileName, ProfileSettings> = {
  local: {
    execution: { workers: '50%', retries: 0, timeoutMs: 30_000, expectTimeoutMs: 5_000 },
    evidence: { trace: 'retain-on-failure', video: 'off', har: false },
    reporters: ['list', 'html', 'summary'],
  },
  ci: {
    execution: { workers: 4, retries: 1, timeoutMs: 45_000, expectTimeoutMs: 10_000 },
    evidence: { trace: 'retain-on-failure', video: 'retain-on-failure', har: true },
    reporters: ['blob', 'github', 'allure', 'summary', 'qase'],
  },
  nightly: {
    execution: { workers: 4, retries: 2, timeoutMs: 60_000, expectTimeoutMs: 10_000 },
    evidence: { trace: 'retain-on-failure', video: 'retain-on-failure', har: true },
    reporters: ['blob', 'github', 'allure', 'summary', 'qase'],
  },
};
