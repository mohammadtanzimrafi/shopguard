import { rm } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { assertAllowedHost, fromRoot, joinUrl, loadTarget, type TargetPack } from '@shopguard/core';
import { UsageError, runMain } from './lib/cli';
import { toolConfig } from './lib/config';
import { npx, run } from './lib/process';

/** Pinned so budgets are judged by the same Lighthouse version on every run. */
export const LHCI_PACKAGE = '@lhci/cli@0.16.1';
export const LIGHTHOUSE_DIR = 'reports/lighthouse';

/**
 * Runs Lighthouse CI against the pack's perf pages with the budgets in perf/lighthouse/lighthouserc.json,
 * writing LHR JSON and manifest.json to reports/lighthouse for the collector.
 */
async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({ args: argv, options: { target: { type: 'string' } } });
  const config = toolConfig(values.target);
  const pack = loadTarget(config.target);
  if (!pack.capabilities.perf) throw new UsageError(`Target ${pack.id} does not declare the perf capability`);
  const urls = lighthouseUrls(pack, config.baseURL);
  for (const url of urls) assertAllowedHost(url, config.heavyToolHosts);

  await rm(fromRoot(LIGHTHOUSE_DIR), { recursive: true, force: true });
  console.log(`Lighthouse CI → ${urls.join(', ')}`);
  return run(npx(lhciArgs(urls)));
}

/** URLs of the pages the pack lists in perf.lighthousePages. */
export function lighthouseUrls(pack: Pick<TargetPack, 'id' | 'pages' | 'perf'>, baseURL: string): string[] {
  const names = pack.perf?.lighthousePages ?? [];
  if (names.length === 0) throw new UsageError(`Target ${pack.id} lists no perf.lighthousePages`);
  return names.map((name) => {
    const page = pack.pages.find((p) => p.name === name);
    if (!page) throw new UsageError(`perf.lighthousePages names "${name}", which is not a page of ${pack.id}`);
    return joinUrl(baseURL, page.path);
  });
}

export function lhciArgs(urls: readonly string[]): string[] {
  return [
    '--yes',
    LHCI_PACKAGE,
    'autorun',
    '--config=perf/lighthouse/lighthouserc.json',
    ...urls.map((url) => `--collect.url=${url}`),
    '--upload.target=filesystem',
    `--upload.outputDir=${LIGHTHOUSE_DIR}`,
  ];
}

if (require.main === module) runMain(main);
