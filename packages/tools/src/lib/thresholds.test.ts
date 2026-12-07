import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import type { RunSummary } from '@shopguard/core';
import { UsageError } from './cli';
import { evaluate, loadThresholds, type Thresholds } from './thresholds';

const thresholds: Thresholds = {
  functional: { maxFailed: 0, maxFlakyRate: 0.02 },
  a11y: { maxNewViolations: 0 },
  visual: { maxDiffs: 0 },
  performance: { searchP95Ms: 800, maxErrorRate: 0.01, lcpMs: 2500 },
  security: { maxZapHigh: 0, maxUntriaged: 0 },
};

const summary = (sections: Partial<RunSummary> = {}): RunSummary => ({
  schemaVersion: 1,
  runId: 'run-1',
  target: 'juice-shop',
  targetVersion: '20.2.0',
  profile: 'nightly',
  commit: 'abc',
  createdAt: '2026-12-07T21:00:00.000Z',
  links: {},
  ...sections,
});

const functional = (failed: number, flakyRate: number): RunSummary['functional'] => ({
  total: 100,
  passed: 100 - failed,
  failed,
  flaky: 0,
  skipped: 0,
  knownDefects: 0,
  retries: 0,
  durationSec: 60,
  flakyRate,
  flakyTests: [],
  slowest: [],
});

describe('evaluate', () => {
  it('passes a run within every limit', () => {
    const result = evaluate(
      summary({
        functional: functional(0, 0.01),
        a11y: { pages: 8, newViolations: 0, baselineViolations: 11 },
        visual: { snapshots: 12, diffs: 0 },
        performance: { searchP95Ms: 512, errorRate: 0.002, lcpMs: { home: 1900 } },
        security: { zapHigh: 0, zapMedium: 4, zapLow: 9, untriaged: 0 },
      }),
      thresholds,
    );
    assert.deepEqual(result.breaches, []);
    assert.deepEqual(result.areas, {
      functional: 'pass',
      a11y: 'pass',
      visual: 'pass',
      performance: 'pass',
      security: 'pass',
    });
  });

  it('reports each breached metric with its actual value and limit', () => {
    const result = evaluate(
      summary({
        functional: functional(2, 0.03),
        performance: { searchP95Ms: 900, lcpMs: { home: 1900, login: 3100 } },
        security: { zapHigh: 1, zapMedium: 0, zapLow: 0, untriaged: 0 },
      }),
      thresholds,
    );
    assert.deepEqual(result.breaches, [
      { area: 'functional', metric: 'failed', actual: 2, limit: 0 },
      { area: 'functional', metric: 'flakyRate', actual: 0.03, limit: 0.02 },
      { area: 'performance', metric: 'searchP95Ms', actual: 900, limit: 800 },
      { area: 'performance', metric: 'lcpMs.login', actual: 3100, limit: 2500 },
      { area: 'security', metric: 'zapHigh', actual: 1, limit: 0 },
    ]);
    assert.equal(result.areas.functional, 'fail');
    assert.equal(result.areas.a11y, 'not-measured');
  });

  it('treats a section without numbers as not measured, never as failed', () => {
    const result = evaluate(summary({ performance: { lcpMs: {} } }), thresholds);
    assert.equal(result.areas.performance, 'not-measured');
    assert.deepEqual(result.checks, []);
  });
});

describe('loadThresholds', () => {
  it('reads the versioned files of the repository', () => {
    assert.deepEqual(loadThresholds(), thresholds);
  });

  it('names a missing or invalid file', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'sg-thresholds-'));
    assert.throws(() => loadThresholds(dir), /Missing thresholds file .*functional\.json/);

    for (const [area, value] of Object.entries({ ...thresholds, visual: { maxDiffs: -1 } })) {
      await writeFile(path.join(dir, `${area}.json`), JSON.stringify(value));
    }
    assert.throws(
      () => loadThresholds(dir),
      (error: Error) => error instanceof UsageError && /visual\.maxDiffs/.test(error.message),
    );
  });
});
