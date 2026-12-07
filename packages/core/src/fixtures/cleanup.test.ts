import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CleanupRegistry } from './cleanup';

describe('CleanupRegistry', () => {
  it('runs tasks in reverse order, keeps going after failures and empties itself', async () => {
    const registry = new CleanupRegistry();
    const ran: string[] = [];
    registry.add('address 1', async () => ran.push('address'));
    registry.add('card 2', async () => {
      throw new Error('HTTP 500');
    });
    registry.add('basket item 3', async () => ran.push('item'));

    assert.deepEqual(await registry.run(), ['card 2: HTTP 500']);
    assert.deepEqual(ran, ['item', 'address']);
    assert.equal(registry.size, 0);
  });
});
