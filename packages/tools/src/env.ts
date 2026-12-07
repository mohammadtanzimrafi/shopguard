import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { joinUrl, waitForHealthy, type Sut } from '@shopguard/core';
import { UsageError, displayPath, oneOf, runMain } from './lib/cli';
import { toolConfig, withDotEnv } from './lib/config';
import { composePath, sutImage } from './lib/docker';
import { run, type Command } from './lib/process';

const ACTIONS = ['up', 'down', 'reset'] as const;
export type EnvAction = (typeof ACTIONS)[number];

/** PrestaShop's installer runs on first start and takes minutes; Juice Shop is up in seconds. */
export const READY_TIMEOUT_SEC = 600;

/**
 * Starts, stops or resets a target's local stack: docker compose with the image pinned in the pack's
 * sut.json. `up` waits for the compose healthchecks, then for the app to answer on its health path
 * through the published port.
 */
async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { target: { type: 'string' } },
  });
  const action = oneOf('The action', positionals[0] ?? '', ACTIONS);
  const config = toolConfig(values.target);
  // The resolved pin, so SG_SUT_TAG and SG_SUT_DIGEST start another release (compare.yml).
  const { sut } = config;

  const composeFile = composePath(config.target);
  if (!existsSync(composeFile)) throw new UsageError(`${displayPath(composeFile)} not found`);

  // compose reads .env next to the compose file only, so the repository .env (SG_ADMIN_PASSWORD) is passed here.
  const env = { ...withDotEnv(), ...composeEnv(sut) };
  for (const command of composeCommands(config.target, action)) {
    const code = await run(command, { env });
    if (code !== 0) return code;
  }
  if (action !== 'down') {
    const health = joinUrl(config.baseURL, sut.healthPath);
    console.log(`Waiting for ${health} …`);
    await waitForHealthy(health, READY_TIMEOUT_SEC * 1000);
    console.log(`✓ ${config.target} ${sut.version} is up at ${config.baseURL}`);
  }
  return 0;
}

/** Variables the compose files read. */
export function composeEnv(sut: Pick<Sut, 'image' | 'tag' | 'digest'>): Record<string, string> {
  return { SG_SUT_IMAGE: sutImage(sut) };
}

export function composeCommands(target: string, action: EnvAction): Command[] {
  const compose = (...args: string[]): Command => ({
    command: 'docker',
    args: ['compose', '-f', `docker/compose.${target}.yml`, '-p', `shopguard-${target}`, ...args],
  });
  const up = compose('up', '--detach', '--wait', '--wait-timeout', String(READY_TIMEOUT_SEC), '--pull', 'missing');
  switch (action) {
    case 'up':
      return [up];
    case 'down':
      return [compose('down', '--remove-orphans')];
    case 'reset':
      return [compose('down', '--volumes', '--remove-orphans'), up];
  }
}

if (require.main === module) runMain(main);
