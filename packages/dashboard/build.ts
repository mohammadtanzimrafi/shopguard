import { copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fromRoot, writeJson } from '@shopguard/core';
import { displayPath, runMain } from '@shopguard/tools/cli';
import { loadThresholds } from '@shopguard/tools/thresholds';
import { buildIndex, readHistory, runFile, uniqueRuns } from './src/history';

const ASSETS = ['index.html', 'app.js', 'styles.css'];
const SOURCE = path.join(__dirname, 'src');

/**
 * Builds the static dashboard: copies the page, writes data/index.json (runs per target with
 * threshold verdicts) and a copy of every run summary under data/runs/. Input is the history
 * folder kept on gh-pages: <history>/<target>/<runId>.json.
 */
async function main(argv: string[]): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: {
      history: { type: 'string', default: 'site/history' },
      out: { type: 'string', default: 'site' },
      thresholds: { type: 'string', default: 'thresholds' },
    },
  });
  const out = fromRoot(values.out);
  // The index and the per-run files must come from the same copy of a run stored twice.
  const runs = uniqueRuns(
    readHistory(fromRoot(values.history), (file, reason) => console.warn(`⚠ Skipped ${file}: ${reason}`)),
  );
  const index = buildIndex(runs, loadThresholds(fromRoot(values.thresholds)));

  await rm(path.join(out, 'data'), { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const asset of ASSETS) await copyFile(path.join(SOURCE, asset), path.join(out, asset));
  await writeJson(path.join(out, 'data', 'index.json'), index);
  for (const { target, summary } of runs) await writeJson(path.join(out, runFile(target, summary.runId)), summary);

  const counts = Object.entries(index.targets).map(([target, entries]) => `${target}: ${entries.length}`);
  console.log(`Dashboard → ${displayPath(out)} (${counts.join(', ') || 'no runs yet'})`);
}

if (require.main === module) runMain(main);
