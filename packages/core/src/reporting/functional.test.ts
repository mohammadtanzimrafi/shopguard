import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { detectFlaky, flakyMarkdown, summarizeFunctional, type FunctionalReport, type TestRecord } from './functional';

const record = (overrides: Partial<TestRecord>): TestRecord => ({
  id: overrides.title ?? 'id',
  title: 'a test',
  file: 'targets/juice-shop/tests/api/a.spec.ts',
  project: 'api',
  outcome: 'expected',
  expectedStatus: 'passed',
  status: 'passed',
  durationMs: 100,
  retries: 0,
  tags: [],
  stories: [],
  qase: [],
  issues: [],
  ...overrides,
});

const report: FunctionalReport = {
  generatedAt: '2026-12-07T21:00:00.000Z',
  status: 'failed',
  durationMs: 61_400,
  tests: [
    record({ title: 'passes', durationMs: 300 }),
    record({ title: 'known defect', expectedStatus: 'failed', status: 'failed' }),
    record({ title: 'fails', outcome: 'unexpected', status: 'failed', retries: 1, durationMs: 900 }),
    record({ title: 'flaky b', outcome: 'flaky', retries: 1 }),
    record({ title: 'flaky a', outcome: 'flaky', retries: 2, project: 'chromium' }),
    record({ title: 'skipped', outcome: 'skipped', status: 'skipped', durationMs: 0 }),
  ],
};

describe('summarizeFunctional', () => {
  const summary = summarizeFunctional(report);

  it('counts outcomes, known defects and retries', () => {
    assert.equal(summary.total, 6);
    assert.equal(summary.passed, 2);
    assert.equal(summary.failed, 1);
    assert.equal(summary.flaky, 2);
    assert.equal(summary.skipped, 1);
    assert.equal(summary.knownDefects, 1);
    assert.equal(summary.retries, 4);
    assert.equal(summary.durationSec, 61);
  });

  it('measures the flaky rate against executed tests only', () => {
    assert.equal(summary.flakyRate, 0.4);
  });

  it('lists the slowest executed tests first', () => {
    assert.deepEqual(
      summary.slowest.slice(0, 2).map((t) => t.title),
      ['fails', 'passes'],
    );
    assert.ok(!summary.slowest.some((t) => t.title === 'skipped'));
  });

  it('applies a filter before counting', () => {
    const chromium = summarizeFunctional(report, (t) => t.project === 'chromium');
    assert.equal(chromium.total, 1);
    assert.equal(chromium.flakyRate, 1);
  });

  it('reports a zero flaky rate when nothing ran', () => {
    assert.equal(summarizeFunctional({ ...report, tests: [] }).flakyRate, 0);
  });
});

describe('detectFlaky', () => {
  it('orders by retries, then title', () => {
    assert.deepEqual(
      detectFlaky(report.tests).map((t) => t.title),
      ['flaky a', 'flaky b'],
    );
  });
});

describe('flakyMarkdown', () => {
  it('flags a rate over budget and lists the tests', () => {
    const markdown = flakyMarkdown(summarizeFunctional(report));
    assert.match(markdown, /Flaky tests: 2 \(40\.00%, ⚠️ over the 2% budget\)/);
    assert.match(markdown, /\| flaky a \| chromium \| 2 \|/);
  });

  it('omits the table when nothing is flaky', () => {
    const clean = flakyMarkdown(summarizeFunctional({ ...report, tests: [record({ title: 'stable' })] }));
    assert.match(clean, /✅ within/);
    assert.doesNotMatch(clean, /\| Test \|/);
  });

  it('escapes pipes in test titles', () => {
    const piped = summarizeFunctional({ ...report, tests: [record({ title: 'a | b', outcome: 'flaky' })] });
    assert.match(flakyMarkdown(piped), /a \\\| b/);
  });
});
