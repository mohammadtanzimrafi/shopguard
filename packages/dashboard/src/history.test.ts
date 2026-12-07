import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import type { RunSummary } from '@shopguard/core';
import { loadThresholds } from '@shopguard/tools/thresholds';
import { buildIndex, metricsOf, readHistory, toEntry, uniqueRuns } from './history';

const thresholds = loadThresholds();

const run = (runId: string, createdAt: string, overrides: Partial<RunSummary> = {}): RunSummary => ({
  schemaVersion: 1,
  runId,
  target: 'juice-shop',
  targetVersion: '20.2.0',
  profile: 'nightly',
  commit: 'a1b2c3d',
  createdAt,
  functional: {
    total: 104,
    passed: 98,
    failed: 0,
    flaky: 2,
    skipped: 4,
    knownDefects: 16,
    retries: 3,
    durationSec: 598,
    flakyRate: 0.02,
    flakyTests: [],
    slowest: [],
  },
  links: {},
  ...overrides,
});

describe('metricsOf', () => {
  it('derives the plotted numbers from a run summary', () => {
    const summary = run('r1', '2026-12-01T21:00:00.000Z', {
      performance: { searchP95Ms: 512, lcpMs: { home: 1900, login: 2300 } },
      security: { zapHigh: 1, zapMedium: 4, zapLow: 9, untriaged: 0 },
    });
    assert.deepEqual(metricsOf(summary), {
      passRate: 0.98,
      flakyRate: 0.02,
      failed: 0,
      newA11yViolations: undefined,
      visualDiffs: undefined,
      searchP95Ms: 512,
      errorRate: undefined,
      worstLcpMs: 2300,
      zapHighMedium: 5,
      durationSec: 598,
      retries: 3,
    });
  });
});

describe('toEntry', () => {
  it('carries the threshold verdict per area', () => {
    const entry = toEntry(
      { target: 'juice-shop', summary: run('r1', '2026-12-01T21:00:00.000Z', { visual: { snapshots: 4, diffs: 1 } }) },
      thresholds,
    );
    assert.equal(entry.status, 'fail');
    assert.equal(entry.areas.visual, 'fail');
    assert.equal(entry.areas.functional, 'pass');
    assert.equal(entry.areas.security, 'not-measured');
    assert.equal(entry.file, 'data/runs/juice-shop/r1.json');
  });
});

describe('buildIndex', () => {
  it('groups runs per target, newest first, keeping the newest copy of a repeated run id', () => {
    const index = buildIndex(
      [
        { target: 'juice-shop', summary: run('r1', '2026-12-01T21:00:00.000Z') },
        { target: 'juice-shop', summary: run('r2', '2026-12-02T21:00:00.000Z') },
        { target: 'juice-shop', summary: run('r1', '2026-12-03T21:00:00.000Z', { targetVersion: '20.2.1' }) },
        { target: 'prestashop', summary: run('p1', '2026-12-02T21:00:00.000Z', { target: 'prestashop' }) },
      ],
      thresholds,
      new Date('2026-12-07T00:00:00.000Z'),
    );
    assert.equal(index.generatedAt, '2026-12-07T00:00:00.000Z');
    assert.deepEqual(
      index.targets['juice-shop']?.map((e) => `${e.runId}@${e.targetVersion}`),
      ['r1@20.2.1', 'r2@20.2.0'],
    );
    assert.equal(index.targets.prestashop?.length, 1);
    assert.deepEqual(index.thresholds, thresholds);
  });

  it('keeps the same copy of a repeated run for the run files as for the index', () => {
    const older = { target: 'juice-shop', summary: run('r1', '2026-12-03T21:00:00.000Z', { targetVersion: '20.2.1' }) };
    const newer = { target: 'juice-shop', summary: run('r1', '2026-12-04T21:00:00.000Z', { targetVersion: '20.2.2' }) };
    for (const order of [
      [older, newer],
      [newer, older],
    ]) {
      assert.deepEqual(uniqueRuns(order), [newer]);
    }
  });
});

describe('readHistory', () => {
  it('reads valid summaries and reports the files it skips', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'sg-history-'));
    const write = async (file: string, content: string) => {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await writeFile(path.join(dir, file), content);
    };
    await write('juice-shop/r1.json', JSON.stringify(run('r1', '2026-12-01T21:00:00.000Z')));
    await write('juice-shop/broken.json', '{');
    await write(
      'juice-shop/other.json',
      JSON.stringify(run('x', '2026-12-01T21:00:00.000Z', { target: 'prestashop' })),
    );
    await write('juice-shop/unsafe.json', JSON.stringify(run('../../escape', '2026-12-01T21:00:00.000Z')));
    await write('juice-shop/notes.txt', 'ignored');

    const skipped: string[] = [];
    const runs = readHistory(dir, (file, reason) => skipped.push(`${path.basename(file)}: ${reason}`));
    assert.deepEqual(
      runs.map((r) => r.summary.runId),
      ['r1'],
    );
    assert.equal(skipped.length, 3);
    assert.ok(skipped.some((s) => s.startsWith('other.json: belongs to prestashop')));
    assert.ok(skipped.some((s) => s.startsWith('unsafe.json: run id has unsafe characters')));
    assert.deepEqual(readHistory(path.join(dir, 'missing')), []);
  });
});
