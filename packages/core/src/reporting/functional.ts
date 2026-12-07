import { z } from 'zod';
import { escapeTableCell } from './markdown';

/** One test as the summary reporter records it: the raw material of run-summary.json and the RTM. */
export const TestRecordSchema = z.object({
  id: z.string(),
  title: z.string(),
  file: z.string(),
  project: z.string(),
  outcome: z.enum(['expected', 'unexpected', 'flaky', 'skipped']),
  expectedStatus: z.enum(['passed', 'failed', 'timedOut', 'skipped', 'interrupted']),
  status: z.enum(['passed', 'failed', 'timedOut', 'skipped', 'interrupted']),
  durationMs: z.number().nonnegative(),
  retries: z.number().int().nonnegative(),
  tags: z.array(z.string()),
  stories: z.array(z.string()),
  qase: z.array(z.string()),
  issues: z.array(z.string()),
});
export type TestRecord = z.infer<typeof TestRecordSchema>;

export const FunctionalReportSchema = z.object({
  generatedAt: z.iso.datetime(),
  status: z.string(),
  durationMs: z.number().nonnegative(),
  tests: z.array(TestRecordSchema),
});
export type FunctionalReport = z.infer<typeof FunctionalReportSchema>;

export interface FunctionalSummary {
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  /** Tests marked test.fail() for a known defect that failed as expected. */
  knownDefects: number;
  retries: number;
  durationSec: number;
  /** Flaky tests as a share of executed tests; the budget is 0.02. */
  flakyRate: number;
  flakyTests: Array<{ title: string; project: string; retries: number }>;
  slowest: Array<{ title: string; project: string; durationMs: number }>;
}

export function summarizeFunctional(
  report: FunctionalReport,
  filter: (t: TestRecord) => boolean = () => true,
): FunctionalSummary {
  const tests = report.tests.filter(filter);
  const count = (outcome: TestRecord['outcome']) => tests.filter((t) => t.outcome === outcome).length;
  const executed = tests.filter((t) => t.outcome !== 'skipped');
  const flakyTests = detectFlaky(tests);
  return {
    total: tests.length,
    passed: count('expected'),
    failed: count('unexpected'),
    flaky: flakyTests.length,
    skipped: count('skipped'),
    knownDefects: tests.filter((t) => t.outcome === 'expected' && t.expectedStatus === 'failed').length,
    retries: tests.reduce((sum, t) => sum + t.retries, 0),
    durationSec: Math.round(report.durationMs / 1000),
    flakyRate: executed.length === 0 ? 0 : round(flakyTests.length / executed.length, 4),
    flakyTests,
    slowest: [...executed]
      .sort((a, b) => b.durationMs - a.durationMs)
      .slice(0, 10)
      .map(({ title, project, durationMs }) => ({ title, project, durationMs })),
  };
}

/** Flaky = failed at least once and then passed on retry. */
export function detectFlaky(tests: readonly TestRecord[]): FunctionalSummary['flakyTests'] {
  return tests
    .filter((t) => t.outcome === 'flaky')
    .map(({ title, project, retries }) => ({ title, project, retries }))
    .sort((a, b) => b.retries - a.retries || a.title.localeCompare(b.title));
}

/** Markdown for the GitHub job summary and PR comments. */
export function flakyMarkdown(summary: FunctionalSummary, budget = 0.02): string {
  const rate = (summary.flakyRate * 100).toFixed(2);
  const verdict = summary.flakyRate <= budget ? '✅ within' : '⚠️ over';
  const lines = [
    `### Flaky tests: ${summary.flaky} (${rate}%, ${verdict} the ${budget * 100}% budget)`,
    '',
    'Tests that passed only on retry. Fix or move to `@quarantine` within a week.',
  ];
  if (summary.flakyTests.length > 0) {
    lines.push('', '| Test | Project | Retries |', '| --- | --- | ---: |');
    for (const t of summary.flakyTests) lines.push(`| ${escapeTableCell(t.title)} | ${t.project} | ${t.retries} |`);
  }
  return `${lines.join('\n')}\n`;
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));
