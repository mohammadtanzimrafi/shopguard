import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { READY_TIMEOUT_SEC, composeCommands, composeEnv } from './env';

const compose = ['compose', '-f', 'docker/compose.juice-shop.yml', '-p', 'shopguard-juice-shop'];
const up = {
  command: 'docker',
  args: [...compose, 'up', '--detach', '--wait', '--wait-timeout', '600', '--pull', 'missing'],
};

describe('env', () => {
  it('starts the stack in the background and waits for its healthchecks', () => {
    assert.deepEqual(composeCommands('juice-shop', 'up'), [up]);
    assert.ok(READY_TIMEOUT_SEC >= 600, "PrestaShop's first start runs its installer");
  });

  it('stops it without touching volumes', () => {
    assert.deepEqual(composeCommands('juice-shop', 'down'), [
      { command: 'docker', args: [...compose, 'down', '--remove-orphans'] },
    ]);
  });

  it('resets it by dropping volumes before starting again', () => {
    assert.deepEqual(composeCommands('juice-shop', 'reset'), [
      { command: 'docker', args: [...compose, 'down', '--volumes', '--remove-orphans'] },
      up,
    ]);
  });

  it('hands compose the pinned image', () => {
    assert.deepEqual(composeEnv({ image: 'prestashop/prestashop', tag: '9.0.0', digest: 'sha256:abc' }), {
      SG_SUT_IMAGE: 'prestashop/prestashop:9.0.0@sha256:abc',
    });
  });
});
