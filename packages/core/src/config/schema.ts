import { z } from 'zod';
import { DEVICE_NAMES } from './devices';

export const PROFILE_NAMES = ['local', 'ci', 'nightly'] as const;
export const ProfileNameSchema = z.enum(PROFILE_NAMES);
export type ProfileName = z.infer<typeof ProfileNameSchema>;

export const REPORTER_NAMES = [
  'list',
  'line',
  'dot',
  'html',
  'json',
  'blob',
  'github',
  'allure',
  'summary',
  'qase',
] as const;
export type ReporterName = (typeof REPORTER_NAMES)[number];

/**
 * The system under test as a pack pins it (targets/<id>/sut.json): image tag and digest. `version` is what the app
 * reports about itself. Leave it out when it is the tag without a leading "v", so an upgrade only changes tag and
 * digest; set it only for tags that do not name the version (e.g. 9.2.1-apache).
 */
export const SutPinSchema = z.object({
  image: z.string().min(1),
  tag: z.string().min(1),
  version: z.string().min(1).optional(),
  digest: z.string().regex(/^sha256:[a-f0-9]{64}$/, 'must be a full sha256 image digest'),
  healthPath: z.string().startsWith('/'),
});
export type SutPin = z.infer<typeof SutPinSchema>;

/** The pin a run uses, after SG_SUT_* overrides: the version is always resolved. */
export const SutSchema = SutPinSchema.required({ version: true });
export type Sut = z.infer<typeof SutSchema>;

/** The version a tag stands for: the tag without a leading "v" before a digit (v20.2.0 → 20.2.0). */
export const versionFromTag = (tag: string): string => tag.replace(/^v(?=\d)/, '');

const ADMIN_PASSWORD_HINT = 'set SG_ADMIN_PASSWORD (see .env.example)';

const TRACE_MODES = ['off', 'on', 'retain-on-failure', 'on-first-retry', 'retain-on-first-failure'] as const;
const VIDEO_MODES = ['off', 'on', 'retain-on-failure', 'on-first-retry'] as const;

export const ConfigSchema = z.object({
  target: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'use a lower-case target id such as juice-shop'),
  profile: ProfileNameSchema,
  runId: z.string().regex(/^[A-Za-z0-9._-]+$/, 'letters, digits, dot, dash and underscore only'),
  baseURL: z.url({ protocol: /^https?$/ }),
  sut: SutSchema,
  devices: z.array(z.enum(DEVICE_NAMES)).min(1),
  execution: z.object({
    workers: z.union([z.number().int().positive(), z.string().regex(/^\d{1,3}%$/)]),
    retries: z.number().int().min(0).max(3),
    timeoutMs: z.number().int().positive(),
    expectTimeoutMs: z.number().int().positive(),
  }),
  evidence: z.object({
    trace: z.enum(TRACE_MODES),
    video: z.enum(VIDEO_MODES),
    har: z.boolean(),
  }),
  reporters: z.array(z.enum(REPORTER_NAMES)).min(1),
  heavyToolHosts: z.array(z.string().min(1)).min(1),
  checkVersion: z.boolean(),
  // With no secret set at all the loader drops the whole object, so both levels carry the hint.
  secrets: z.object(
    {
      adminPassword: z.string(ADMIN_PASSWORD_HINT).min(1, ADMIN_PASSWORD_HINT),
      qaseToken: z.string().min(1).optional(),
    },
    ADMIN_PASSWORD_HINT,
  ),
});

export type Config = z.infer<typeof ConfigSchema>;
export type ConfigInput = z.input<typeof ConfigSchema>;
