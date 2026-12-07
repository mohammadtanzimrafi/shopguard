import path from 'node:path';
import { parseArgs } from 'node:util';
import { request } from '@playwright/test';
import {
  REPO_ROOT,
  assertAllowedHost,
  createRoleSession,
  loadTarget,
  type Config,
  type SignedInSession,
  type StorageState,
  type TargetPack,
} from '@shopguard/core';
import { UsageError, oneOf, runMain } from './lib/cli';
import { toolConfig } from './lib/config';
import { dockerBaseUrl, dockerRunArgs, toolImage, writableDir } from './lib/docker';
import { run, type Command } from './lib/process';

export const ZAP_MODES = ['baseline', 'api'] as const;
export type ZapMode = (typeof ZAP_MODES)[number];

/** Sequence number of the throwaway scan account, well clear of the per-worker test accounts. */
const SCAN_ACCOUNT_SEQUENCE = 900;
/** ZAP exits 1 (FAIL) or 2 (WARN) when it finds alerts; the thresholds step judges those, not this one. */
const ALERTS_FOUND = new Set([1, 2]);

/**
 * Runs an OWASP ZAP scan in the pinned image on sg-net, signed in as a throwaway customer.
 * baseline: the Automation Framework plan of the pack; api: an API scan of the pack's OpenAPI document.
 */
async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: { mode: { type: 'string', default: 'baseline' }, target: { type: 'string' } },
  });
  const mode = oneOf('--mode', values.mode, ZAP_MODES);
  const config = toolConfig(values.target);
  const pack = loadTarget(config.target);
  if (!pack.capabilities.zap) throw new UsageError(`Target ${pack.id} does not declare the zap capability`);

  const targetUrl = dockerBaseUrl(config.baseURL, config.target);
  assertAllowedHost(targetUrl, config.heavyToolHosts);
  await writableDir(path.join(REPO_ROOT, 'reports', 'zap'));

  const credentials = await scanCredentials(config, pack);
  const command = zapCommand({ mode, pack, targetUrl });
  const as = credentials ? ` (signed in as a throwaway customer, ${credentials.header} header)` : ' (as a guest)';
  console.log(`ZAP ${mode} scan → ${targetUrl}${as}`);
  const code = await run(command, { env: { ...process.env, ...zapEnv(targetUrl, credentials) } });
  if (ALERTS_FOUND.has(code)) {
    console.log(`ZAP reported alerts (exit ${code}); \`npm run collect\` and \`npm run thresholds\` decide.`);
    return 0;
  }
  return code;
}

interface ZapCommandInput {
  mode: ZapMode;
  pack: Pick<TargetPack, 'id' | 'security'>;
  targetUrl: string;
}

const MOUNT = { plans: '/zap/wrk/sg', reports: '/zap/wrk/out' } as const;

export function zapCommand({ mode, pack, targetUrl }: ZapCommandInput): Command {
  const volumes = [
    { host: path.join(REPO_ROOT, 'security', 'zap'), container: MOUNT.plans, readOnly: true },
    { host: path.join(REPO_ROOT, 'reports', 'zap'), container: MOUNT.reports },
  ];
  const image = toolImage('zap');
  if (mode === 'baseline') {
    const plan = pack.security?.zapContext;
    if (!plan) throw new UsageError(`Target ${pack.id} has no security.zapContext`);
    return {
      command: 'docker',
      args: dockerRunArgs({
        image,
        volumes,
        env: ['SG_ZAP_TARGET', 'SG_ZAP_AUTH'],
        args: ['zap.sh', '-cmd', '-autorun', `${MOUNT.plans}/contexts/${plan}`],
      }),
    };
  }
  return {
    command: 'docker',
    args: dockerRunArgs({
      image,
      volumes,
      env: ['ZAP_AUTH_HEADER', 'ZAP_AUTH_HEADER_VALUE'],
      // zap-api-scan.py resolves -c and -J relative to /zap/wrk.
      args: [
        'zap-api-scan.py',
        '-t',
        apiDefinitionPath(pack),
        '-f',
        'openapi',
        '-O',
        targetUrl,
        '-c',
        'sg/rules.tsv',
        '-J',
        'out/zap-api.json',
      ],
    }),
  };
}

/** The pack names its OpenAPI document by repository path under security/zap/. */
export function apiDefinitionPath(pack: Pick<TargetPack, 'id' | 'security'>): string {
  const definition = pack.security?.apiDefinition;
  if (!definition) throw new UsageError(`Target ${pack.id} has no security.apiDefinition`);
  const relative = path.posix.relative('security/zap', definition.replaceAll('\\', '/'));
  if (relative.startsWith('..'))
    throw new UsageError(`security.apiDefinition must live under security/zap/ (got ${definition})`);
  return `${MOUNT.plans}/${relative}`;
}

/** The request header that carries a signed-in session into the scan. */
export interface ScanCredentials {
  header: 'Authorization' | 'Cookie';
  value: string;
}

/**
 * Values reach the container through the docker CLI's environment, never its argv. The pack's ZAP plan puts
 * SG_ZAP_AUTH in the header it expects (Juice Shop: Authorization, PrestaShop: Cookie); the API scan names it.
 */
export function zapEnv(targetUrl: string, credentials: ScanCredentials | undefined): Record<string, string> {
  return {
    SG_ZAP_TARGET: targetUrl,
    SG_ZAP_AUTH: credentials?.value ?? '',
    ...(credentials && { ZAP_AUTH_HEADER: credentials.header, ZAP_AUTH_HEADER_VALUE: credentials.value }),
  };
}

/**
 * How a session signs requests: its Authorization header when the pack has one (token APIs such as Juice Shop's),
 * else its Cookie header or the storage-state cookies for the app's host (cookie sessions such as PrestaShop's).
 */
export function sessionCredentials(
  session: Pick<SignedInSession, 'headers' | 'storageState'>,
  baseURL: string,
): ScanCredentials | undefined {
  const header = (name: string) => Object.entries(session.headers).find(([key]) => key.toLowerCase() === name)?.[1];
  const authorization = header('authorization');
  if (authorization) return { header: 'Authorization', value: authorization };
  const cookie = header('cookie') || cookieHeader(session.storageState, baseURL);
  return cookie ? { header: 'Cookie', value: cookie } : undefined;
}

/** The Cookie header value for the cookies a storage state holds for the base URL's host (`a=1; b=2`). */
export function cookieHeader(state: StorageState, baseURL: string): string {
  const { hostname } = new URL(baseURL);
  return (
    state.cookies
      // A leading dot marks a domain cookie (subdomains too); without one the cookie is host-only.
      .filter(({ domain }) => {
        const cookieDomain = domain.toLowerCase();
        return cookieDomain.startsWith('.') ? `.${hostname}`.endsWith(cookieDomain) : hostname === cookieDomain;
      })
      .map(({ name, value }) => `${name}=${value}`)
      .join('; ')
  );
}

/** Registers and signs in a fresh customer through the pack's AuthStrategy and returns how its requests are signed. */
async function scanCredentials(config: Config, pack: TargetPack): Promise<ScanCredentials | undefined> {
  const context = await request.newContext({ baseURL: config.baseURL });
  try {
    const deps = { config, target: pack, request: context, workerIndex: 0 };
    const session = await createRoleSession('customer', deps, SCAN_ACCOUNT_SEQUENCE);
    const credentials = sessionCredentials(session, config.baseURL);
    if (!credentials)
      console.warn('⚠ The session has neither an Authorization header nor cookies; ZAP scans as a guest.');
    return credentials;
  } finally {
    await context.dispose();
  }
}

if (require.main === module) runMain(main);
