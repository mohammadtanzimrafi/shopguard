import { parseArgs } from 'node:util';
import {
  FunctionalReportSchema,
  escapeTableCell,
  fromRoot,
  writeJson,
  type FunctionalReport,
  type TestRecord,
} from '@shopguard/core';
import { UsageError, runMain } from './lib/cli';
import { appendStepSummary } from './lib/github';
import { requireValidated } from './lib/json';
import { isQuarantine } from './lib/projects';

/**
 * Compares two functional reports of the same suite, run against the pinned release of the app and an upgrade
 * candidate (compare.yml). Prints a markdown diff and exits 1 when the candidate fails a test, no longer reproduces
 * a known defect, or lost a test, so the upgrade PR stays red until someone has reviewed the differences.
 */
async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: {
      pinned: { type: 'string' },
      candidate: { type: 'string' },
      'pinned-label': { type: 'string', default: 'pinned' },
      'candidate-label': { type: 'string', default: 'candidate' },
      json: { type: 'string', default: 'reports/compare.json' },
    },
  });
  if (!values.pinned || !values.candidate) {
    throw new UsageError(
      'Usage: compare-runs --pinned <functional.json> --candidate <functional.json> [--pinned-label v1] [--candidate-label v2]',
    );
  }

  const comparison = compareRuns(readReport(values.pinned), readReport(values.candidate));
  const markdown = comparisonMarkdown(comparison, {
    pinned: values['pinned-label'],
    candidate: values['candidate-label'],
  });
  console.log(markdown);
  await appendStepSummary(markdown);
  await writeJson(fromRoot(values.json), comparison);
  return comparison.changes.some((change) => change.blocking) ? 1 : 0;
}

function readReport(file: string): FunctionalReport {
  return requireValidated(fromRoot(file), FunctionalReportSchema, 'Pass the functional.json of each run.');
}

// ---- Comparison --------------------------------------------------------------------------------------

export const RESULTS = ['passed', 'known defect', 'failed', 'defect gone', 'flaky', 'skipped'] as const;
export type Result = (typeof RESULTS)[number];
type Side = Result | 'missing';

/** What a test's record means for an upgrade review. */
export function resultOf(test: Pick<TestRecord, 'outcome' | 'expectedStatus' | 'status'>): Result {
  if (test.outcome === 'skipped' || test.outcome === 'flaky') return test.outcome;
  const knownDefect = test.expectedStatus === 'failed';
  if (test.outcome === 'expected') return knownDefect ? 'known defect' : 'passed';
  return knownDefect && test.status === 'passed' ? 'defect gone' : 'failed';
}

export interface Change {
  test: string;
  project: string;
  pinned: Side;
  candidate: Side;
  /** Needs a decision before the upgrade merges: a failure, a vanished defect or a lost test. */
  blocking: boolean;
}

export interface RunTotals extends Record<Result, number> {
  total: number;
  durationSec: number;
}

export interface Comparison {
  pinned: RunTotals;
  candidate: RunTotals;
  unchanged: number;
  changes: Change[];
}

const BLOCKING = new Set<Side>(['failed', 'defect gone', 'missing']);
const keyOf = (test: TestRecord) => `${test.project}\u0000${test.file}\u0000${test.title}`;

export function compareRuns(pinned: FunctionalReport, candidate: FunctionalReport): Comparison {
  const index = (report: FunctionalReport) =>
    new Map(report.tests.filter((test) => !isQuarantine(test)).map((test) => [keyOf(test), test]));
  const [before, after] = [index(pinned), index(candidate)];

  const changes: Change[] = [];
  let unchanged = 0;
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const [old, now] = [before.get(key), after.get(key)];
    const record = now ?? old;
    if (!record) continue;
    const change = {
      test: record.title,
      project: record.project,
      pinned: old ? resultOf(old) : 'missing',
      candidate: now ? resultOf(now) : 'missing',
    } satisfies Omit<Change, 'blocking'>;
    if (change.pinned === change.candidate) unchanged++;
    else changes.push({ ...change, blocking: BLOCKING.has(change.candidate) });
  }

  changes.sort(
    (a, b) =>
      Number(b.blocking) - Number(a.blocking) || a.test.localeCompare(b.test) || a.project.localeCompare(b.project),
  );
  return { pinned: totals(pinned, before), candidate: totals(candidate, after), unchanged, changes };
}

function totals(report: FunctionalReport, tests: Map<string, TestRecord>): RunTotals {
  const counts = Object.fromEntries(RESULTS.map((result) => [result, 0])) as Record<Result, number>;
  for (const test of tests.values()) counts[resultOf(test)]++;
  return { ...counts, total: tests.size, durationSec: Math.round(report.durationMs / 1000) };
}

// ---- Markdown ----------------------------------------------------------------------------------------

const ADVICE: Partial<Record<Side, string>> = {
  failed: 'a regression in the candidate: file a bug, or fix the test if the app changed on purpose',
  'defect gone': 'the defect is fixed upstream: close its report and remove `knownDefect()`',
  missing: 'the test ran on one side only: check capabilities and skips',
};

export function comparisonMarkdown(comparison: Comparison, labels: { pinned: string; candidate: string }): string {
  const { pinned, candidate, changes } = comparison;
  const blocking = changes.filter((change) => change.blocking).length;
  const verdict =
    changes.length === 0
      ? '✅ No result changed: the candidate behaves like the pinned release.'
      : `${blocking > 0 ? '❌' : '⚠️'} ${changes.length} result(s) changed, ${blocking} need a decision before the upgrade merges.`;

  const rows: Array<[string, (t: RunTotals) => number]> = [
    ['Tests', (t) => t.total],
    ...RESULTS.map((result): [string, (t: RunTotals) => number] => [capitalize(result), (t) => t[result]]),
    ['Duration (s)', (t) => t.durationSec],
  ];
  const lines = [
    `### Upgrade comparison: ${labels.pinned} → ${labels.candidate}`,
    '',
    verdict,
    '',
    `| | ${labels.pinned} | ${labels.candidate} |`,
    '| --- | ---: | ---: |',
    ...rows.map(([label, pick]) => `| ${label} | ${pick(pinned)} | ${pick(candidate)} |`),
  ];
  if (changes.length > 0) {
    lines.push(
      '',
      '#### Changed results',
      '',
      `| Test | Project | ${labels.pinned} | ${labels.candidate} |`,
      '| --- | --- | --- | --- |',
    );
    for (const change of changes) {
      const flag = change.blocking ? '❌ ' : '';
      lines.push(
        `| ${flag}${escapeTableCell(change.test)} | ${change.project} | ${change.pinned} | ${change.candidate} |`,
      );
    }
    const seen = [...new Set(changes.map((change) => change.candidate))].filter((side) => ADVICE[side]);
    if (seen.length > 0) lines.push('', ...seen.map((side) => `- **${side}**: ${ADVICE[side]}.`));
  }
  return lines.join('\n');
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

if (require.main === module) runMain(main);
