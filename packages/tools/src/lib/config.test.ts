import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { ADMIN_PASSWORD_PLACEHOLDER, toolConfig, toolEnv, withDotEnv } from './config';

async function dotEnv(content: string): Promise<string> {
  const file = path.join(await mkdtemp(path.join(tmpdir(), 'sg-env-')), '.env');
  await writeFile(file, content);
  return file;
}

describe('toolEnv', () => {
  it('reads .env but lets the process environment win', async () => {
    const file = await dotEnv('SG_TARGET=prestashop\nSG_BASE_URL=http://localhost:8080\n');
    const env = toolEnv({ SG_TARGET: 'juice-shop' }, file);
    assert.equal(env.SG_TARGET, 'juice-shop');
    assert.equal(env.SG_BASE_URL, 'http://localhost:8080');
  });

  it('fills in a placeholder admin password only when none is set', async () => {
    const file = await dotEnv('SG_ADMIN_PASSWORD=from-file\n');
    assert.equal(
      toolEnv({}, path.join(path.dirname(file), 'missing.env')).SG_ADMIN_PASSWORD,
      ADMIN_PASSWORD_PLACEHOLDER,
    );
    assert.equal(toolEnv({}, file).SG_ADMIN_PASSWORD, 'from-file');
    assert.equal(toolEnv({ SG_ADMIN_PASSWORD: 'from-env' }, file).SG_ADMIN_PASSWORD, 'from-env');
  });

  it('never hands the placeholder to child processes such as docker compose', async () => {
    const file = await dotEnv('SG_TARGET=prestashop\n');
    assert.equal(withDotEnv({}, file).SG_ADMIN_PASSWORD, undefined);
    assert.equal(withDotEnv({}, file).SG_TARGET, 'prestashop');
  });
});

describe('toolConfig', () => {
  it('loads the configuration without an admin password and honours --target', () => {
    const config = toolConfig('juice-shop', toolEnv({ SG_PROFILE: 'nightly' }, 'missing.env'));
    assert.equal(config.target, 'juice-shop');
    assert.equal(config.profile, 'nightly');
  });
});
