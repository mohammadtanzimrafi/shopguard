import { parseArgs } from 'node:util';
import { FunctionalReportSchema, flakyMarkdown, fromRoot, summarizeFunctional } from '@shopguard/core';
import { runMain } from './lib/cli';
import { appendStepSummary } from './lib/github';
import { requireValidated } from './lib/json';
import { isFunctional } from './lib/projects';
import { loadThresholds } from './lib/thresholds';

/**
 * Prints the tests that passed only on retry, measured against the flaky budget in
 * thresholds/functional.json. Informational: the thresholds step is the gate.
 */
async function main(argv: string[]): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: { input: { type: 'string', default: 'reports/functional.json' } },
  });
  const report = requireValidated(
    fromRoot(values.input),
    FunctionalReportSchema,
    'Run the tests with the summary reporter first.',
  );
  const markdown = flakyMarkdown(summarizeFunctional(report, isFunctional), loadThresholds().functional.maxFlakyRate);
  console.log(markdown);
  await appendStepSummary(markdown);
}

if (require.main === module) runMain(main);
