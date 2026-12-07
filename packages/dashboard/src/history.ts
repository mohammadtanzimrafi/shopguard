import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { RunSummarySchema, errorMessage, readJsonSync, type RunSummary } from '@shopguard/core';
import { evaluate, type Area, type AreaStatus, type Thresholds } from '@shopguard/tools/thresholds';

/** Numbers the trend cards plot, one set per run. */
export interface RunMetrics {
  passRate?: number;
  flakyRate?: number;
  failed?: number;
  newA11yViolations?: number;
  visualDiffs?: number;
  searchP95Ms?: number;
  errorRate?: number;
  worstLcpMs?: number;
  zapHighMedium?: number;
  durationSec?: number;
  retries?: number;
}

export interface RunEntry {
  runId: string;
  createdAt: string;
  profile: string;
  targetVersion: string;
  commit: string;
  branch?: string;
  status: 'pass' | 'fail';
  areas: Record<Area, AreaStatus>;
  metrics: RunMetrics;
  links: RunSummary['links'];
  /** The full run summary, relative to the site root. */
  file: string;
}

export interface DashboardIndex {
  generatedAt: string;
  thresholds: Thresholds;
  /** Runs per target, newest first. */
  targets: Record<string, RunEntry[]>;
}

export interface StoredRun {
  target: string;
  summary: RunSummary;
}

/** Ids end up in URLs and file names, so only plain ones are published. */
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Reads <history>/<target>/<runId>.json. Files that are not valid run summaries are reported and skipped. */
export function readHistory(dir: string, onSkip: (file: string, reason: string) => void = () => {}): StoredRun[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && SAFE_ID.test(entry.name))
    .flatMap((entry) =>
      readdirSync(path.join(dir, entry.name))
        .filter((name) => name.endsWith('.json'))
        .flatMap((name) => {
          const file = path.join(dir, entry.name, name);
          const summary = parseRun(file, entry.name, onSkip);
          return summary ? [{ target: entry.name, summary }] : [];
        }),
    );
}

function parseRun(
  file: string,
  target: string,
  onSkip: (file: string, reason: string) => void,
): RunSummary | undefined {
  let data: unknown;
  try {
    data = readJsonSync(file);
  } catch (error) {
    onSkip(file, errorMessage(error));
    return undefined;
  }
  const parsed = RunSummarySchema.safeParse(data);
  if (!parsed.success) onSkip(file, 'not a valid run summary');
  else if (parsed.data.target !== target) onSkip(file, `belongs to ${parsed.data.target}, not ${target}`);
  else if (!SAFE_ID.test(parsed.data.runId)) onSkip(file, 'run id has unsafe characters');
  else return parsed.data;
  return undefined;
}

export function metricsOf({ functional: f, a11y, visual, performance: p, security: s }: RunSummary): RunMetrics {
  const executed = f ? f.total - f.skipped : 0;
  const lcp = Object.values(p?.lcpMs ?? {});
  return {
    passRate: f && executed > 0 ? round(f.passed / executed) : undefined,
    flakyRate: f?.flakyRate,
    failed: f?.failed,
    newA11yViolations: a11y?.newViolations,
    visualDiffs: visual?.diffs,
    searchP95Ms: p?.searchP95Ms,
    errorRate: p?.errorRate,
    worstLcpMs: lcp.length > 0 ? Math.max(...lcp) : undefined,
    zapHighMedium: s && s.zapHigh + s.zapMedium,
    durationSec: f?.durationSec,
    retries: f?.retries,
  };
}

export function toEntry({ target, summary }: StoredRun, thresholds: Thresholds): RunEntry {
  const { areas, breaches } = evaluate(summary, thresholds);
  return {
    runId: summary.runId,
    createdAt: summary.createdAt,
    profile: summary.profile,
    targetVersion: summary.targetVersion,
    commit: summary.commit,
    branch: summary.branch,
    status: breaches.length === 0 ? 'pass' : 'fail',
    areas,
    metrics: metricsOf(summary),
    links: summary.links,
    file: runFile(target, summary.runId),
  };
}

export const runFile = (target: string, runId: string) => `data/runs/${target}/${runId}.json`;

/** One copy per target and run id: the newest, when a run was stored twice. */
export function uniqueRuns(runs: readonly StoredRun[]): StoredRun[] {
  const newest = new Map<string, StoredRun>();
  for (const run of runs) {
    const key = `${run.target}/${run.summary.runId}`;
    const existing = newest.get(key);
    if (!existing || existing.summary.createdAt < run.summary.createdAt) newest.set(key, run);
  }
  return [...newest.values()];
}

/** Groups runs per target, newest first; a run id seen twice keeps its newest copy. */
export function buildIndex(runs: readonly StoredRun[], thresholds: Thresholds, now = new Date()): DashboardIndex {
  const byTarget = new Map<string, RunEntry[]>();
  for (const run of uniqueRuns(runs)) {
    byTarget.set(run.target, [...(byTarget.get(run.target) ?? []), toEntry(run, thresholds)]);
  }
  const targets = Object.fromEntries(
    [...byTarget].map(([target, entries]) => [
      target,
      entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.runId.localeCompare(a.runId)),
    ]),
  );
  return { generatedAt: now.toISOString(), thresholds, targets };
}

const round = (value: number) => Number(value.toFixed(4));
