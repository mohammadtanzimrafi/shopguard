import { existsSync, readdirSync } from 'node:fs';
import { z } from 'zod';
import { SutPinSchema } from '../config/schema';
import { fromRoot } from '../util/files';
import { TARGET_CONTRACT_VERSION, type TargetPack } from './contract';

export class TargetError extends Error {
  override readonly name = 'TargetError';
}

const fn = (name: string) =>
  z.custom<(...args: never[]) => unknown>((v) => typeof v === 'function', `${name} must be a function`);

/** Runtime check of the parts of a pack the core relies on. Types alone cannot guard a pack loaded by name. */
const PackSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  name: z.string().min(1),
  contractVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  baseURL: z.url(),
  sut: SutPinSchema.extend({ versionProbe: fn('sut.versionProbe').optional() }),
  roles: z.object({
    guest: z.object({ description: z.string() }),
    customer: z.object({ description: z.string() }),
    admin: z.object({ description: z.string(), seeded: z.object({ email: z.string() }).optional() }),
  }),
  auth: z.object({ createAccount: fn('auth.createAccount'), signIn: fn('auth.signIn') }),
  pages: z
    .array(z.object({ name: z.string().regex(/^[a-z0-9-]+$/), path: z.string().startsWith('/') }).loose())
    .min(1)
    .refine((pages) => new Set(pages.map((p) => p.name)).size === pages.length, 'page names must be unique'),
  capabilities: z.object({
    api: z.boolean(),
    checkout: z.boolean(),
    languages: z.array(z.string()).min(1),
    a11y: z.boolean(),
    visual: z.boolean(),
    perf: z.boolean(),
    zap: z.boolean(),
  }),
});

const cache = new Map<string, TargetPack>();

/** Packs are workspace packages named @shopguard/target-<id>; the core finds them by name, never by import. */
export function loadTarget(id: string): TargetPack {
  const hit = cache.get(id);
  if (hit) return hit;

  const moduleId = `@shopguard/target-${id}`;
  let loaded: unknown;
  try {
    // Dynamic by design: the core must not import any target statically (see ADR-009).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require(moduleId);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND' && String(error).includes(moduleId)) {
      throw new TargetError(`Unknown target "${id}". Available targets: ${listTargets().join(', ') || 'none'}.`);
    }
    throw error;
  }

  const pack = assertTargetPack((loaded as { default?: unknown }).default ?? loaded, id);
  cache.set(id, pack);
  return pack;
}

export function assertTargetPack(candidate: unknown, expectedId?: string): TargetPack {
  const parsed = PackSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new TargetError(`Target pack "${expectedId ?? '?'}" breaks the contract:\n${z.prettifyError(parsed.error)}`);
  }
  const pack = candidate as TargetPack;
  if (expectedId && pack.id !== expectedId) {
    throw new TargetError(`Package @shopguard/target-${expectedId} declares id "${pack.id}"`);
  }
  const [major] = pack.contractVersion.split('.');
  const [coreMajor] = TARGET_CONTRACT_VERSION.split('.');
  if (major !== coreMajor) {
    throw new TargetError(
      `Target "${pack.id}" implements contract ${pack.contractVersion}, core expects ${TARGET_CONTRACT_VERSION}`,
    );
  }
  return pack;
}

/** Target ids found under targets/ (folders with a target.ts). */
export function listTargets(): string[] {
  const dir = fromRoot('targets');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(fromRoot('targets', entry.name, 'target.ts')))
    .map((entry) => entry.name)
    .sort();
}
