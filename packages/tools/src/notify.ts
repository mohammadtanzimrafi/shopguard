import { parseArgs } from 'node:util';
import { errorMessage, fromRoot, type RunSummary } from '@shopguard/core';
import { z } from 'zod';
import { runMain } from './lib/cli';
import { toolEnv } from './lib/config';
import { warn } from './lib/github';
import { readValidated } from './lib/json';
import { readSummary } from './lib/summary';
import { BreachSchema, type Breach } from './lib/thresholds';

/**
 * Posts a short run summary to a Slack-compatible chat webhook (SG_CHAT_WEBHOOK).
 * Optional by design: without the secret it skips, and a failed post warns instead of failing the run.
 */
async function main(argv: string[]): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: {
      summary: { type: 'string', default: 'reports/run-summary.json' },
      breaches: { type: 'string', default: 'reports/breaches.json' },
    },
  });
  const webhook = toolEnv().SG_CHAT_WEBHOOK;
  if (!webhook) {
    console.log('Chat notification skipped: SG_CHAT_WEBHOOK is not set.');
    return;
  }
  // Only this tool uses the webhook, so a malformed one skips the post instead of failing the run.
  if (!z.url({ protocol: /^https?$/ }).safeParse(webhook).success) {
    warn('Chat notification skipped: SG_CHAT_WEBHOOK is not an http(s) URL.');
    return;
  }
  const summary = readSummary(fromRoot(values.summary));
  const breaches = readValidated(fromRoot(values.breaches), z.array(BreachSchema)) ?? [];
  try {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: chatMessage(summary, breaches) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    console.log('Chat notification sent.');
  } catch (error) {
    // The webhook URL is a secret: report the failure without it.
    warn(`Chat notification failed: ${errorMessage(error)}`);
  }
}

export function chatMessage(summary: RunSummary, breaches: readonly Breach[]): string {
  const { functional: f, a11y, visual, performance: p, security: s, links } = summary;
  const headline = `${breaches.length === 0 ? '✅' : '❌'} ShopGuard ${summary.profile} · ${summary.target} ${summary.targetVersion}`;
  const lines = [
    headline,
    f &&
      `Functional: ${f.passed} passed, ${f.failed} failed, ${f.flaky} flaky (${percent(f.flakyRate)}), ${f.knownDefects} known defects`,
    a11y && `Accessibility: ${a11y.newViolations} new violations on ${a11y.pages} pages`,
    visual && `Visual: ${visual.diffs} diffs in ${visual.snapshots} snapshots`,
    p?.searchP95Ms !== undefined && `Search p95: ${p.searchP95Ms} ms, errors ${percent(p.errorRate ?? 0)}`,
    s && `ZAP: ${s.zapHigh} high, ${s.zapMedium} medium, ${s.untriaged} untriaged`,
    breaches.length > 0 &&
      `Breaches: ${breaches.map((b) => `${b.area} ${b.metric} ${b.actual} > ${b.limit}`).join('; ')}`,
    [links.dashboard && `Dashboard: ${links.dashboard}`, links.run && `Run: ${links.run}`].filter(Boolean).join(' · '),
  ];
  return lines.filter((line): line is string => typeof line === 'string' && line.length > 0).join('\n');
}

const percent = (rate: number) => `${(rate * 100).toFixed(1)}%`;

if (require.main === module) runMain(main);
