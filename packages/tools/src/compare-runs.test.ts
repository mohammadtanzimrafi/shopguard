import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FunctionalReport, TestRecord } from '@shopguard/core';
import { compareRuns, comparisonMarkdown, resultOf } from './compare-runs';

const record = (title: string, result: Partial<TestRecord> = {}): TestRecord => ({
  id: title,
  title,
  file: 'targets/juice-shop/tests/api/basket.spec.ts',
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
  ...result,
});

const knownDefect = { expectedStatus: 'failed', status: 'failed' } as const;
const report = (tests: TestRecord[], durationMs = 60_000): FunctionalReport => ({
  generatedAt: '2026-12-07T21:00:00.000Z',
  status: 'passed',
  durationMs,
  tests,
});

describe('resultOf', () => {
  it('tells passes, known defects, failures and vanished defects apart', () => {
    assert.equal(resultOf(record('a')), 'passed');
    assert.equal(resultOf(record('b', knownDefect)), 'known defect');
    assert.equal(resultOf(record('c', { outcome: 'unexpected', status: 'failed' })), 'failed');
    assert.equal(
      resultOf(record('d', { outcome: 'unexpected', expectedStatus: 'failed', status: 'passed' })),
      'defect gone',
    );
    assert.equal(resultOf(record('e', { outcome: 'flaky' })), 'flaky');
    assert.equal(resultOf(record('f', { outcome: 'skipped', status: 'skipped' })), 'skipped');
  });
});

describe('compareRuns', () => {
  const pinned = report([
    record('stays green'),
    record('breaks'),
    record('defect fixed upstream', knownDefect),
    record('gets flaky'),
    record('removed'),
    record('quarantined', { project: 'quarantine', outcome: 'unexpected', status: 'failed' }),
  ]);
  const candidate = report(
    [
      record('stays green'),
      record('breaks', { outcome: 'unexpected', status: 'failed' }),
      record('defect fixed upstream', { outcome: 'unexpected', expectedStatus: 'failed', status: 'passed' }),
      record('gets flaky', { outcome: 'flaky', retries: 1 }),
      record('added'),
    ],
    90_000,
  );
  const comparison = compareRuns(pinned, candidate);

  it('lists every changed result, blocking ones first', () => {
    assert.equal(comparison.unchanged, 1);
    assert.deepEqual(
      comparison.changes.map(({ test, pinned: before, candidate: after, blocking }) => [test, before, after, blocking]),
      [
        ['breaks', 'passed', 'failed', true],
        ['defect fixed upstream', 'known defect', 'defect gone', true],
        ['removed', 'passed', 'missing', true],
        ['added', 'missing', 'passed', false],
        ['gets flaky', 'passed', 'flaky', false],
      ],
    );
  });

  it('counts each side without the quarantine project', () => {
    assert.equal(comparison.pinned.total, 5);
    assert.equal(comparison.pinned['known defect'], 1);
    assert.equal(comparison.candidate.failed, 1);
    assert.equal(comparison.candidate.durationSec, 90);
  });

  it('writes a verdict, a totals table and advice for each kind of blocking change', () => {
    const markdown = comparisonMarkdown(comparison, { pinned: 'v20.2.0', candidate: 'v20.3.0' });
    assert.match(markdown, /^### Upgrade comparison: v20\.2\.0 → v20\.3\.0/);
    assert.match(markdown, /❌ 5 result\(s\) changed, 3 need a decision/);
    assert.match(markdown, /\| Known defect \| 1 \| 0 \|/);
    assert.match(markdown, /\| ❌ breaks \| api \| passed \| failed \|/);
    assert.match(markdown, /\*\*defect gone\*\*: the defect is fixed upstream/);
  });

  it('reports identical runs as unchanged', () => {
    const same = compareRuns(pinned, pinned);
    assert.deepEqual(same.changes, []);
    assert.match(comparisonMarkdown(same, { pinned: 'a', candidate: 'b' }), /✅ No result changed/);
  });
});
