import { fromRoot, loadConfig, readDotEnv, type Config } from '@shopguard/core';

/** Tools never sign in as the seeded admin, so a missing admin password must not stop them. */
export const ADMIN_PASSWORD_PLACEHOLDER = 'not-used-by-tools';

/** The process environment over the repository .env file, as child processes such as docker compose need it. */
export function withDotEnv(env: NodeJS.ProcessEnv = process.env, dotEnvFile = fromRoot('.env')): NodeJS.ProcessEnv {
  return { ...readDotEnv(dotEnvFile), ...env };
}

/** The environment a tool's configuration is read from: withDotEnv plus a placeholder admin password if none is set. */
export function toolEnv(env: NodeJS.ProcessEnv = process.env, dotEnvFile = fromRoot('.env')): NodeJS.ProcessEnv {
  const merged = withDotEnv(env, dotEnvFile);
  return { ...merged, SG_ADMIN_PASSWORD: merged.SG_ADMIN_PASSWORD || ADMIN_PASSWORD_PLACEHOLDER };
}

/** The run configuration for a tool, optionally for another target than SG_TARGET. */
export function toolConfig(target?: string, env: NodeJS.ProcessEnv = toolEnv()): Config {
  return loadConfig({ env, overrides: target ? { target } : {} });
}
