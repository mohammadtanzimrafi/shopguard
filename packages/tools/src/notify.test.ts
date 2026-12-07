import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { RunSummary } from '@shopguard/core';
import { chatMessage } from './notify';

const summary: RunSummary = {
  schemaVersion: 1,
  runId: '20261207-210000-nightly-412',
  target: 'juice-shop',
  targetVersion: '20.2.0',
  profile: 'nightly',
  commit: 'a1b2c3d',
  createdAt: '2026-12-07T21:40:00.000Z',
  functional: {
    total: 190,
    passed: 186,
    failed: 2,
    flaky: 3,
    skipped: 4,
    knownDefects: 16,
    retries: 5,
    durationSec: 598,
    flakyRate: 0.0161,
    flakyTests: [],
    slowest: [],
  },
  performance: { searchP95Ms: 512, errorRate: 0.002, lcpMs: { home: 1900 } },
  security: { zapHigh: 0, zapMedium: 4, zapLow: 7, untriaged: 0 },
  links: { dashboard: 'https://acme.github.io/shopguard/', run: 'https://github.com/acme/shopguard/actions/runs/99' },
};

describe('chatMessage', () => {
  it('summarises a green run in a few lines with links', () => {
    assert.equal(
      chatMessage(summary, []),
      [
        '✅ ShopGuard nightly · juice-shop 20.2.0',
        'Functional: 186 passed, 2 failed, 3 flaky (1.6%), 16 known defects',
        'Search p95: 512 ms, errors 0.2%',
        'ZAP: 0 high, 4 medium, 0 untriaged',
        'Dashboard: https://acme.github.io/shopguard/ · Run: https://github.com/acme/shopguard/actions/runs/99',
      ].join('\n'),
    );
  });

  it('leads with a red mark and lists the breaches', () => {
    const message = chatMessage({ ...summary, links: {} }, [
      { area: 'functional', metric: 'failed', actual: 2, limit: 0 },
    ]);
    assert.match(message, /^❌ /);
    assert.match(message, /Breaches: functional failed 2 > 0/);
    assert.doesNotMatch(message, /Dashboard/);
  });
});
