import path from 'node:path';
import type { FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';
import { REPO_ROOT, writeJson } from '../util/files';
import type { FunctionalReport, TestRecord } from './functional';

interface Options {
  outputFile?: string;
}

/**
 * Writes reports/functional.json: one record per test with outcome, retries, tags and traceability
 * annotations. Works in a normal run and in `playwright merge-reports`, so shards fold into one file.
 */
export default class SummaryReporter implements Reporter {
  private readonly outputFile: string;
  private root?: Suite;

  constructor(options: Options = {}) {
    // SG_SUMMARY_FILE lets tools (e.g. the RTM generator with --list) redirect the output.
    this.outputFile = path.resolve(
      REPO_ROOT,
      process.env.SG_SUMMARY_FILE ?? options.outputFile ?? 'reports/functional.json',
    );
  }

  onBegin(_config: unknown, suite: Suite): void {
    this.root = suite;
  }

  async onEnd(result: FullResult): Promise<void> {
    const report: FunctionalReport = {
      generatedAt: new Date().toISOString(),
      status: result.status,
      durationMs: Math.round(result.duration),
      tests: (this.root?.allTests() ?? []).map(toRecord),
    };
    await writeJson(this.outputFile, report);
  }

  printsToStdio(): boolean {
    return false;
  }
}

function toRecord(test: TestCase): TestRecord {
  const last = test.results.at(-1);
  const annotations = (type: string) =>
    test.annotations.filter((a) => a.type === type && a.description).map((a) => a.description as string);
  return {
    id: test.id,
    // titlePath: ['', project, file, ...describe blocks, title]
    title: test.titlePath().slice(3).join(' › '),
    file: path.relative(REPO_ROOT, test.location.file).replaceAll('\\', '/'),
    project: test.parent.project()?.name ?? '',
    outcome: test.outcome(),
    expectedStatus: test.expectedStatus,
    status: last?.status ?? 'skipped',
    durationMs: Math.round(test.results.reduce((sum, r) => sum + r.duration, 0)),
    retries: Math.max(0, test.results.length - 1),
    tags: test.tags,
    stories: annotations('story'),
    qase: annotations('QaseID'),
    issues: annotations('issue'),
  };
}
