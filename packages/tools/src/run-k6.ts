import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { REPO_ROOT, assertAllowedHost, loadTarget, type Config, type TargetPack } from '@shopguard/core';
import { ID_PATTERN, UsageError, oneOf, runMain } from './lib/cli';
import { toolConfig } from './lib/config';
import { dockerBaseUrl, dockerRunArgs, toolImage, writableDir } from './lib/docker';
import { run, type Command } from './lib/process';

export const K6_PROFILES = ['smoke', 'load', 'stress', 'spike'] as const;
export type K6Profile = (typeof K6_PROFILES)[number];

/**
 * Runs a k6 scenario against the configured target, locally or in the pinned k6 image on sg-net.
 * The host allow-list is checked first; k6's own thresholds decide the exit code (99 on breach).
 */
async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: {
      scenario: { type: 'string' },
      profile: { type: 'string', default: 'smoke' },
      target: { type: 'string' },
      docker: { type: 'boolean', default: false },
    },
  });
  if (!values.scenario) throw new UsageError('--scenario is required, e.g. --scenario search');
  const profile = oneOf('--profile', values.profile, K6_PROFILES);
  const config = toolConfig(values.target);
  const pack = loadTarget(config.target);
  if (!pack.capabilities.perf) throw new UsageError(`Target ${pack.id} does not declare the perf capability`);

  const script = resolveScenario(config.target, values.scenario);
  const baseURL = values.docker ? dockerBaseUrl(config.baseURL, config.target) : config.baseURL;
  assertAllowedHost(baseURL, config.heavyToolHosts);

  const summary = `reports/k6/${values.scenario}-${profile}.json`;
  await writableDir(path.join(REPO_ROOT, 'reports', 'k6'));
  const env = k6Env({ config, pack, baseURL, profile });
  const command = k6Command({ script, summary, env, docker: values.docker });

  console.log(`k6 ${values.scenario} (${profile}) → ${baseURL}`);
  const code = await run(command, { env: { ...process.env, ...env } });
  if (code === 99) console.error(`✗ k6 thresholds failed; see ${summary}`);
  return code;
}

/** A pack's own flow wins over a generic scenario of the same name. */
export function resolveScenario(targetId: string, name: string, root = REPO_ROOT): string {
  if (!ID_PATTERN.test(name)) throw new UsageError(`Invalid scenario name "${name}"`);
  const found = scenarioDirs(targetId)
    .map((dir) => `${dir}/${name}.js`)
    .find((file) => existsSync(path.join(root, file)));
  if (!found) {
    const available = listScenarios(targetId, root);
    throw new UsageError(`No k6 scenario "${name}". Available: ${available.join(', ') || 'none'}`);
  }
  return found;
}

export function listScenarios(targetId: string, root = REPO_ROOT): string[] {
  const names = scenarioDirs(targetId).flatMap((dir) => {
    const abs = path.join(root, dir);
    return existsSync(abs) ? readdirSync(abs).filter((f) => f.endsWith('.js')) : [];
  });
  return [...new Set(names.map((f) => f.slice(0, -3)))].sort();
}

const scenarioDirs = (targetId: string) => [`targets/${targetId}/perf/k6`, 'perf/k6/scenarios'];

interface K6EnvInput {
  config: Pick<Config, 'heavyToolHosts' | 'runId'>;
  pack: Pick<TargetPack, 'pages' | 'perf'>;
  baseURL: string;
  profile: K6Profile;
}

/** Everything a scenario reads from __ENV. k6 scripts re-check the host against SG_HEAVY_TOOL_HOSTS. */
export function k6Env({ config, pack, baseURL, profile }: K6EnvInput): Record<string, string> {
  const search = pack.perf?.search;
  return {
    SG_BASE_URL: baseURL,
    SG_HEAVY_TOOL_HOSTS: config.heavyToolHosts.join(','),
    SG_K6_PROFILE: profile,
    SG_RUN_ID: config.runId,
    SG_PAGE_PATHS: perfPagePaths(pack.pages).join(','),
    ...(search && {
      SG_SEARCH_PATH: search.path,
      SG_SEARCH_PARAM: search.queryParam,
      SG_SEARCH_TERMS: search.terms.join(','),
    }),
  };
}

/** Server paths of the perf pages: a hash route is served by the document before the '#'. */
export function perfPagePaths(pages: TargetPack['pages']): string[] {
  const paths = pages.filter((p) => p.suites?.includes('perf')).map((p) => p.path.split('#')[0] || '/');
  return [...new Set(paths)];
}

interface K6CommandInput {
  script: string;
  summary: string;
  env: Record<string, string>;
  docker: boolean;
}

/** Paths are repository-relative: the repository is the working directory locally and /work in Docker. */
export function k6Command({ script, summary, env, docker }: K6CommandInput): Command {
  const k6Args = ['run', '--summary-export', summary, script];
  if (!docker) return { command: 'k6', args: k6Args };
  return {
    command: 'docker',
    args: dockerRunArgs({
      image: toolImage('k6'),
      volumes: [{ host: REPO_ROOT, container: '/work' }],
      workdir: '/work',
      env: Object.keys(env),
      args: k6Args,
    }),
  };
}

if (require.main === module) runMain(main);
