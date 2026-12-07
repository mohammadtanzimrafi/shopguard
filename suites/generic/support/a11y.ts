import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import {
  findKnownDefect,
  fromRoot,
  readJsonSync,
  writeJson,
  type A11yFinding,
  type A11yReport,
  type TargetPack,
} from '@shopguard/core';

/** axe rule tags for WCAG 2.2 level A and AA (axe tags each rule with the version that added it). */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Violating node count per axe rule id. */
export type RuleCounts = Record<string, number>;
/** Accepted violations per page name: the ratchet only lets these counts go down. */
export type A11yBaseline = Record<string, RuleCounts>;

type Violation = Awaited<ReturnType<AxeBuilder['analyze']>>['violations'][number];

export interface Comparison {
  newViolations: string[];
  accepted: string[];
  /** Rules now below their baseline count: the baseline can be tightened. */
  improved: string[];
}

export async function scan(page: Page, exclude: readonly string[] = []): Promise<Violation[]> {
  const builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  for (const selector of exclude) builder.exclude(selector);
  return (await builder.analyze()).violations;
}

export function countByRule(violations: readonly Violation[]): RuleCounts {
  return Object.fromEntries(violations.map((violation) => [violation.id, violation.nodes.length]));
}

export function compare(current: RuleCounts, baseline: RuleCounts = {}): Comparison {
  const allowed = (rule: string) => baseline[rule] ?? 0;
  const entries = Object.entries(current);
  return {
    newViolations: entries.filter(([rule, count]) => count > allowed(rule)).map(([rule]) => rule),
    accepted: entries.filter(([rule, count]) => count <= allowed(rule)).map(([rule]) => rule),
    improved: Object.entries(baseline)
      .filter(([rule, count]) => (current[rule] ?? 0) < count)
      .map(([rule]) => rule),
  };
}

export function findings(violations: readonly Violation[]): A11yFinding[] {
  return violations.map(({ id, impact, help, nodes }) => ({ id, impact: impact ?? null, help, nodes: nodes.length }));
}

const baselineFile = (targetId: string) => fromRoot('suites', 'generic', 'a11y', 'baselines', `${targetId}.json`);

export function readBaseline(targetId: string): A11yBaseline {
  return readJsonSync<A11yBaseline>(baselineFile(targetId)) ?? {};
}

/**
 * Records a page's current counts as its baseline and drops pages no longer scanned.
 * Synchronous read-modify-write: the update run executes the suite in a single worker.
 */
export function updateBaseline(
  targetId: string,
  page: string,
  counts: RuleCounts,
  scannedPages: readonly string[],
): void {
  const baseline: A11yBaseline = { ...readBaseline(targetId), [page]: sortKeys(counts) };
  const kept = Object.fromEntries(
    scannedPages.filter((name) => name in baseline).map((name) => [name, baseline[name]]),
  );
  const file = baselineFile(targetId);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(kept, null, 2)}\n`, 'utf8');
}

export function writeReport(report: A11yReport): Promise<void> {
  return writeJson(fromRoot('reports', 'a11y', `${report.target}-${report.page}.json`), report);
}

function sortKeys(counts: RuleCounts): RuleCounts {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}

export interface AuditOptions {
  target: TargetPack;
  page: string;
  /** Names of every page the suite scans, so the baseline drops pages that left the manifest. */
  scannedPages: readonly string[];
  /** Record the current counts as the new baseline instead of comparing against it. */
  update: boolean;
}

export interface Audit {
  report: A11yReport;
  violations: Violation[];
  comparison: Comparison;
}

/** Scans the open page, applies the baseline ratchet (or records a new baseline) and writes the page report. */
export async function audit(page: Page, options: AuditOptions): Promise<Audit> {
  const { target, scannedPages, update } = options;
  const violations = await scan(page, target.ui?.transientSelectors);
  const counts = countByRule(violations);
  if (update) updateBaseline(target.id, options.page, counts, scannedPages);
  const comparison = compare(counts, readBaseline(target.id)[options.page]);
  const report: A11yReport = {
    target: target.id,
    page: options.page,
    url: page.url(),
    violations: findings(violations),
    newViolations: comparison.newViolations,
    baselineViolations: comparison.accepted.length,
  };
  await writeReport(report);
  return { report, violations, comparison };
}

/** Links accepted violations to the pack's known defects and flags rules whose baseline can be tightened. */
export function annotate(testInfo: TestInfo, target: TargetPack, { accepted, improved }: Comparison): void {
  for (const rule of accepted) {
    const defect = findKnownDefect(target, `a11y:${rule}`);
    if (defect) testInfo.annotations.push({ type: 'issue', description: `${defect.id} ${defect.link}` });
  }
  if (improved.length > 0) {
    testInfo.annotations.push({
      type: 'a11y-improved',
      description: `${improved.join(', ')} now below baseline; run with SG_A11Y_UPDATE_BASELINE=1 to tighten it`,
    });
  }
}
