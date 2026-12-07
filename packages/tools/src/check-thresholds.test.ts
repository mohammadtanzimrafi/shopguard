import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { RunSummary } from '@shopguard/core';
import { thresholdsMarkdown } from './check-thresholds';
import { evaluate, loadThresholds } from './lib/thresholds';

const summary: RunSummary = {
  schemaVersion: 1,
  runId: 'run-7',
  target: 'juice-shop',
  targetVersion: '20.2.0',
  profile: 'ci',
  commit: 'abc',
  createdAt: '2026-12-07T21:00:00.000Z',
  visual: { snapshots: 12, diffs: 1 },
  a11y: { pages: 8, newViolations: 0, baselineViolations: 3 },
  links: {},
};

describe('thresholdsMarkdown', () => {
  const markdown = thresholdsMarkdown(summary, evaluate(summary, loadThresholds()));

  it('gives the verdict and one row per check', () => {
    assert.match(markdown, /^### Quality gate: ❌ 1 threshold breach\(es\)/);
    assert.match(markdown, /\| visual \| diffs \| 1 \| 0 \| ❌ \|/);
    assert.match(markdown, /\| a11y \| newViolations \| 0 \| 0 \| ✅ \|/);
  });

  it('names the areas the run did not measure', () => {
    assert.match(markdown, /Not measured in this run: functional, performance, security\./);
  });
});
