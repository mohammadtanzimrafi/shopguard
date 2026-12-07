import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ConfigError, createRunId, loadConfig } from './loader';
import { PROFILES } from './profiles';

/** An explicit env keeps the real .env file and process.env out of the test. */
const env = (vars: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv => ({ SG_ADMIN_PASSWORD: 'secret', ...vars });

describe('loadConfig', () => {
  it('layers core defaults, the target manifest and the local profile', () => {
    const config = loadConfig({ env: env() });
    assert.equal(config.target, 'juice-shop');
    assert.equal(config.profile, 'local');
    assert.equal(config.baseURL, 'http://localhost:3000');
    assert.equal(config.sut.version, '20.2.0');
    assert.deepEqual(config.execution, PROFILES.local.execution);
    assert.deepEqual(config.heavyToolHosts, ['localhost', '127.0.0.1', 'sut']);
  });

  it('picks the ci profile on CI unless SG_PROFILE says otherwise', () => {
    assert.equal(loadConfig({ env: env({ CI: 'true' }) }).profile, 'ci');
    assert.equal(loadConfig({ env: env({ CI: 'true', SG_PROFILE: 'nightly' }) }).profile, 'nightly');
  });

  it('lets SG_* variables override the profile, and overrides win over both', () => {
    const config = loadConfig({
      env: env({
        SG_PROFILE: 'ci',
        SG_RETRIES: '3',
        SG_WORKERS: '25%',
        SG_DEVICES: 'chromium, webkit',
        SG_CHECK_VERSION: 'no',
      }),
      overrides: { execution: { retries: 0 } },
    });
    assert.equal(config.execution.retries, 0);
    assert.equal(config.execution.workers, '25%');
    assert.equal(config.execution.timeoutMs, PROFILES.ci.execution.timeoutMs);
    assert.deepEqual(config.devices, ['chromium', 'webkit']);
    assert.equal(config.checkVersion, false);
  });

  it('uses SG_RUN_ID and SG_BASE_URL when set', () => {
    const config = loadConfig({ env: env({ SG_RUN_ID: 'run-42', SG_BASE_URL: 'http://127.0.0.1:3001' }) });
    assert.equal(config.runId, 'run-42');
    assert.equal(config.baseURL, 'http://127.0.0.1:3001');
  });

  it('derives the app version from the image tag unless one is given', () => {
    assert.equal(loadConfig({ env: env() }).sut.tag, 'v20.2.0');
    const candidate = loadConfig({ env: env({ SG_SUT_TAG: 'v20.3.0', SG_SUT_DIGEST: `sha256:${'a'.repeat(64)}` }) });
    assert.deepEqual([candidate.sut.tag, candidate.sut.version], ['v20.3.0', '20.3.0']);
    const explicit = loadConfig({ env: env({ SG_SUT_TAG: '20.3.0-slim', SG_SUT_VERSION: '20.3.0' }) });
    assert.equal(explicit.sut.version, '20.3.0');
  });

  it('treats an empty optional secret as absent', () => {
    const config = loadConfig({ env: env({ SG_QASE_TOKEN: '' }) });
    assert.equal(config.secrets.qaseToken, undefined);
  });

  it('returns a frozen config and leaves the profile tables untouched', () => {
    const config = loadConfig({ env: env() });
    assert.ok(Object.isFrozen(config.execution));
    assert.equal(Object.isFrozen(PROFILES.local.execution), false);
  });

  it('stops with a readable error when a setting is invalid', () => {
    assert.throws(() => loadConfig({ env: env({ SG_PROFILE: 'staging' }) }), /Unknown profile "staging"/);
    assert.throws(() => loadConfig({ env: env({ SG_CHECK_VERSION: 'maybe' }) }), ConfigError);
    assert.throws(() => loadConfig({ env: env({ SG_BASE_URL: 'ftp://example.com' }) }), /baseURL/);
    assert.throws(() => loadConfig({ env: env({ SG_RETRIES: '7' }) }), /execution\.retries/);
    assert.throws(() => loadConfig({ env: {} }), /SG_ADMIN_PASSWORD/);
  });

  it('names the available targets when the target is unknown', () => {
    assert.throws(
      () => loadConfig({ env: env({ SG_TARGET: 'no-such-shop' }) }),
      /Unknown target "no-such-shop".*juice-shop/,
    );
  });
});

describe('createRunId', () => {
  const now = new Date('2026-12-07T21:00:05.123Z');

  it('is sortable and ends with the CI run number', () => {
    assert.equal(createRunId('nightly', { GITHUB_RUN_NUMBER: '412' }, now), '20261207-210005-nightly-412');
  });

  it('uses a short random suffix outside CI', () => {
    assert.match(createRunId('local', {}, now), /^20261207-210005-local-[a-z0-9]{1,4}$/);
  });
});
