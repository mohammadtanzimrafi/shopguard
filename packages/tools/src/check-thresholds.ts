import { parseArgs } from 'node:util';
import { fromRoot, writeJson, type RunSummary } from '@shopguard/core';
import { runMain } from './lib/cli';
import { appendStepSummary } from './lib/github';
import { readSummary } from './lib/summary';
import { AREAS, evaluate, loadThresholds, type Evaluation } from './lib/thresholds';

/**
 * Compares run-summary.json with thresholds/*.json, writes reports/breaches.json for the issue step
 * and exits 1 on any breach. Sections the run did not produce are reported as not measured.
 */
async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: {
      summary: { type: 'string', default: 'reports/run-summary.json' },
      thresholds: { type: 'string', default: 'thresholds' },
      out: { type: 'string', default: 'reports/breaches.json' },
    },
  });
  const summary = readSummary(fromRoot(values.summary));
  const result = evaluate(summary, loadThresholds(fromRoot(values.thresholds)));

  await writeJson(fromRoot(values.out), result.breaches);
  const markdown = thresholdsMarkdown(summary, result);
  console.log(markdown);
  await appendStepSummary(markdown);
  return result.breaches.length > 0 ? 1 : 0;
}

export function thresholdsMarkdown(summary: RunSummary, { checks, breaches, areas }: Evaluation): string {
  const verdict = breaches.length === 0 ? '✅ All thresholds met' : `❌ ${breaches.length} threshold breach(es)`;
  const lines = [
    `### Quality gate: ${verdict}`,
    '',
    `${summary.target} ${summary.targetVersion} · run \`${summary.runId}\` (${summary.profile})`,
  ];
  if (checks.length > 0) {
    lines.push('', '| Area | Metric | Actual | Limit | Result |', '| --- | --- | ---: | ---: | --- |');
    for (const c of checks) {
      lines.push(`| ${c.area} | ${c.metric} | ${format(c.actual)} | ${format(c.limit)} | ${c.passed ? '✅' : '❌'} |`);
    }
  }
  const unmeasured = AREAS.filter((area) => areas[area] === 'not-measured');
  if (unmeasured.length > 0) lines.push('', `Not measured in this run: ${unmeasured.join(', ')}.`);
  return lines.join('\n');
}

const format = (value: number) => String(Number.isInteger(value) ? value : Number(value.toFixed(4)));

if (require.main === module) runMain(main);
