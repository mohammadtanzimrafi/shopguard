import type { APIRequestContext } from '@playwright/test';
import type { Config } from '../config/schema';
import type { Account, AuthContext, Persona, RoleSession, StorageState, TargetPack } from '../target/contract';
import { fromRoot, readJsonSync, writeJson } from '../util/files';
import { EMPTY_STORAGE_STATE, cookieFor, mergeStorageStates } from './storage';

const ADMIN_SESSION_FILE = fromRoot('.auth', 'admin.json');

/** Customer slots per worker: each persona gets its own account and sequence number. */
const CUSTOMER_SEQUENCE: Partial<Record<Persona, number>> = { customer: 1, customerB: 2 };

export interface SessionDeps {
  config: Config;
  target: TargetPack;
  request: APIRequestContext;
  workerIndex: number;
}

/**
 * Worker-scoped, lazy sessions: each persona is signed in once per worker, on first use.
 * No two workers ever share a mutable account (ADR-004).
 */
export class SessionPool {
  private readonly sessions = new Map<Persona, Promise<RoleSession>>();

  constructor(private readonly deps: SessionDeps) {}

  get(persona: Persona): Promise<RoleSession> {
    let session = this.sessions.get(persona);
    if (!session) {
      session = this.create(persona);
      this.sessions.set(persona, session);
    }
    return session;
  }

  private async create(persona: Persona): Promise<RoleSession> {
    const { config, workerIndex } = this.deps;
    if (persona === 'admin') {
      const saved = readJsonSync<SavedSession>(ADMIN_SESSION_FILE);
      if (saved?.runId === config.runId) return saved.session;
    }
    const session = await createRoleSession(persona, this.deps);
    await writeJson(fromRoot('.auth', `${persona}-w${workerIndex}.json`), session);
    if (session.account) console.log(`[shopguard] worker ${workerIndex} ${persona}: ${session.account.email}`);
    return session;
  }
}

interface SavedSession {
  runId: string;
  session: RoleSession;
}

/** Signs in the seeded admin once per run (global setup) and shares the session with all workers. */
export async function prepareAdminSession(deps: Omit<SessionDeps, 'workerIndex'>): Promise<void> {
  if (!deps.target.roles.admin.seeded) return;
  const session = await createRoleSession('admin', { ...deps, workerIndex: 0 });
  await writeJson(ADMIN_SESSION_FILE, { runId: deps.config.runId, session } satisfies SavedSession);
}

/**
 * Signs a persona in through the pack's AuthStrategy, on top of the pack's preset cookies. A customer gets a
 * new account in the given slot; pooled personas have fixed slots, so callers that need extra accounts (a
 * fresh customer per test, the ZAP scan user) pass their own.
 */
export async function createRoleSession(
  persona: Persona,
  deps: SessionDeps,
  sequence = CUSTOMER_SEQUENCE[persona] ?? 0,
): Promise<RoleSession> {
  const { config, target, request, workerIndex } = deps;
  const base = baseStorageState(target, config.baseURL);
  if (persona === 'guest') return { persona, headers: {}, storageState: base, data: {} };

  const ctx: AuthContext = {
    request,
    baseURL: config.baseURL,
    runId: config.runId,
    workerIndex,
    sequence,
  };
  const account = await accountFor(persona, target, config, ctx);
  const signedIn = await target.auth.signIn(account, ctx);
  return {
    persona,
    account,
    headers: signedIn.headers,
    storageState: mergeStorageStates(base, signedIn.storageState),
    initScript: signedIn.initScript,
    data: signedIn.data ?? {},
  };
}

/** The pack's preset cookies, bound to the host of this run's baseURL. */
export function baseStorageState(target: TargetPack, baseURL: string): StorageState {
  const cookies = Object.entries(target.ui?.cookies ?? {}).map(([name, value]) => cookieFor(baseURL, name, value));
  return { ...EMPTY_STORAGE_STATE, cookies };
}

async function accountFor(persona: Persona, target: TargetPack, config: Config, ctx: AuthContext): Promise<Account> {
  if (persona === 'admin') {
    const seeded = target.roles.admin.seeded;
    if (!seeded) throw new Error(`Target "${target.id}" declares no seeded admin account`);
    return { role: 'admin', email: seeded.email, password: config.secrets.adminPassword };
  }
  return target.auth.createAccount('customer', ctx);
}
