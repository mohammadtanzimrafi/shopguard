import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { meta } from './meta';

describe('meta', () => {
  it('turns stories and Qase ids into annotations and passes tags through', () => {
    assert.deepEqual(meta({ story: ['US-26', 'US-30'], qase: 42, tags: ['@api', '@security'] }), {
      tag: ['@api', '@security'],
      annotation: [
        { type: 'story', description: 'US-26' },
        { type: 'story', description: 'US-30' },
        { type: 'QaseID', description: '42' },
      ],
    });
  });

  it('needs only a story', () => {
    assert.deepEqual(meta({ story: 'US-01' }), { tag: [], annotation: [{ type: 'story', description: 'US-01' }] });
  });
});
