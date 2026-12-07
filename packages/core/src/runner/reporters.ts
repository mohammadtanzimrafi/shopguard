import path from 'node:path';
import type { ReporterDescription } from '@playwright/test';
import type { Config, ReporterName } from '../config/schema';
import { fromRoot } from '../util/files';

export const SUMMARY_REPORTER = path.join(__dirname, '../reporting/summary-reporter.ts');

const HTML: ReporterDescription = ['html', { open: 'never', outputFolder: fromRoot('playwright-report') }];
const JSON_REPORT: ReporterDescription = ['json', { outputFile: fromRoot('reports', 'playwright.json') }];
const SUMMARY: ReporterDescription = [SUMMARY_REPORTER, { outputFile: 'reports/functional.json' }];

/** What `playwright merge-reports` folds shard blobs into: the reports a single run writes, at the same paths. */
export const MERGE_REPORTERS: readonly ReporterDescription[] = [HTML, JSON_REPORT, SUMMARY];

/** Maps the profile's reporter names to Playwright reporters. Qase switches off without a token. */
export function buildReporters(config: Config): ReporterDescription[] {
  const { qaseToken } = config.secrets;
  const reporters: Record<ReporterName, ReporterDescription | undefined> = {
    list: ['list'],
    line: ['line'],
    dot: ['dot'],
    html: HTML,
    json: JSON_REPORT,
    blob: ['blob', { outputDir: fromRoot('blob-report') }],
    github: ['github'],
    allure: [
      'allure-playwright',
      {
        resultsDir: fromRoot('allure-results'),
        detail: true,
        suiteTitle: true,
        environmentInfo: {
          target: config.target,
          version: config.sut.version,
          profile: config.profile,
          run: config.runId,
        },
      },
    ],
    summary: SUMMARY,
    qase: qaseToken
      ? [
          'playwright-qase-reporter',
          {
            mode: 'testops',
            testops: {
              api: { token: qaseToken },
              project: process.env.SG_QASE_PROJECT ?? 'SG',
              uploadAttachments: false,
              run: { title: `ShopGuard ${config.target} ${config.runId}`, complete: true },
            },
          },
        ]
      : undefined,
  };
  return config.reporters.flatMap((name) => {
    const reporter = reporters[name];
    return reporter ? [reporter] : [];
  });
}
