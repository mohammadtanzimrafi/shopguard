import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  A11yReportSchema,
  FunctionalReportSchema,
  REPO_ROOT,
  RunSummarySchema,
  fromRoot,
  loadTarget,
  summarizeFunctional,
  writeJson,
  type A11yReport,
  type Config,
  type FunctionalReport,
  type PageSpec,
  type RunSummary,
} from '@shopguard/core';
import { z } from 'zod';
import { displayPath, runMain } from './lib/cli';
import { toolConfig, toolEnv } from './lib/config';
import { actionsRunUrl } from './lib/github';
import { readValidated } from './lib/json';
import { isFunctional, isVisualProject } from './lib/projects';

/**
 * The single decision point of a run: normalises every runner's JSON under reports/ into one
 * run-summary.json, validated by the core schema. A source that is missing leaves its section out.
 */
async function main(argv: string[]): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: {
      reports: { type: 'string', default: 'reports' },
      out: { type: 'string', default: 'reports/run-summary.json' },
      target: { type: 'string' },
    },
  });
  const env = toolEnv();
  const config = toolConfig(values.target, env);
  const summary = collect({
    dir: fromRoot(values.reports),
    config,
    pages: loadTarget(config.target).pages,
    rulesFile: fromRoot('security', 'zap', 'rules.tsv'),
    env,
  });
  const out = fromRoot(values.out);
  await writeJson(out, summary);
  console.log(describe(summary, displayPath(out)));
}

export interface CollectOptions {
  dir: string;
  config: Pick<Config, 'target' | 'runId' | 'profile' | 'sut'>;
  pages: readonly PageSpec[];
  rulesFile: string;
  env: NodeJS.ProcessEnv;
  now?: Date;
}

export function collect({ dir, config, pages, rulesFile, env, now = new Date() }: CollectOptions): RunSummary {
  const functional = readFunctional(path.join(dir, 'functional.json'));
  const k6 = readK6(path.join(dir, 'k6'));
  const lighthouse = readLighthouse(path.join(dir, 'lighthouse'), pages);
  return RunSummarySchema.parse({
    schemaVersion: 1,
    runId: config.runId,
    target: config.target,
    targetVersion: config.sut.version,
    profile: config.profile,
    commit: env.GITHUB_SHA ?? git('rev-parse', 'HEAD') ?? 'unknown',
    branch: env.GITHUB_HEAD_REF || env.GITHUB_REF_NAME || git('rev-parse', '--abbrev-ref', 'HEAD'),
    createdAt: now.toISOString(),
    functional: functional && functionalSection(functional),
    visual: functional && visualSection(functional),
    a11y: a11ySection(readA11y(path.join(dir, 'a11y'), config.target)),
    performance:
      k6 || lighthouse ? { ...k6, lcpMs: lighthouse?.lcpMs ?? {}, clsScore: lighthouse?.clsScore } : undefined,
    security: securitySection(readZap(path.join(dir, 'zap')), readTriaged(rulesFile)),
    links: runLinks(config.target, env),
  });
}

// ---- Functional and visual (reports/functional.json from the summary reporter) -------------------

export function functionalSection(report: FunctionalReport): RunSummary['functional'] {
  const summary = summarizeFunctional(report, isFunctional);
  return summary.total === 0 ? undefined : summary;
}

export function visualSection(report: FunctionalReport): RunSummary['visual'] {
  const executed = report.tests.filter((t) => isVisualProject(t.project) && t.outcome !== 'skipped');
  if (executed.length === 0) return undefined;
  return { snapshots: executed.length, diffs: executed.filter((t) => t.outcome === 'unexpected').length };
}

function readFunctional(file: string): FunctionalReport | undefined {
  return readValidated(file, FunctionalReportSchema);
}

// ---- Accessibility (reports/a11y/<target>-<page>.json from the generic a11y suite) ----------------

export function a11ySection(reports: readonly A11yReport[]): RunSummary['a11y'] {
  if (reports.length === 0) return undefined;
  return {
    pages: new Set(reports.map((r) => r.page)).size,
    newViolations: sum(reports.map((r) => r.newViolations.length)),
    baselineViolations: sum(reports.map((r) => r.baselineViolations)),
  };
}

function readA11y(dir: string, target: string): A11yReport[] {
  return jsonFiles(dir)
    .map((file) => readValidated(file, A11yReportSchema))
    .filter((report): report is A11yReport => report?.target === target);
}

// ---- Performance (k6 --summary-export and Lighthouse CI filesystem upload) ------------------------

export const K6SummarySchema = z.object({
  metrics: z
    .object({
      http_req_duration: z.object({ 'p(95)': z.number().nonnegative() }).loose(),
      http_req_failed: z
        .object({ value: z.number().min(0).max(1) })
        .loose()
        .optional(),
    })
    .loose(),
});

export function k6Section(summary: z.infer<typeof K6SummarySchema>): { searchP95Ms: number; errorRate?: number } {
  const { http_req_duration: duration, http_req_failed: failed } = summary.metrics;
  return { searchP95Ms: Math.round(duration['p(95)']), errorRate: failed?.value };
}

/**
 * Profiles whose search summary the gate judges, in order of preference: load is the expected peak (US-37), smoke
 * is what pull requests run. Stress and spike exist to cross the limit, so they never feed the gate.
 */
const GATE_PROFILES = ['load', 'smoke'] as const;

function readK6(dir: string) {
  for (const profile of GATE_PROFILES) {
    const summary = readValidated(path.join(dir, `search-${profile}.json`), K6SummarySchema);
    if (summary) return k6Section(summary);
  }
  return undefined;
}

const ManifestSchema = z.array(
  z.object({ url: z.string(), jsonPath: z.string(), isRepresentativeRun: z.boolean().optional() }).loose(),
);
const LhrSchema = z.object({
  audits: z.record(z.string(), z.object({ numericValue: z.number().optional() }).loose()),
});

export interface LighthouseRun {
  url: string;
  lhr: z.infer<typeof LhrSchema>;
}

/** Keys Lighthouse results by page name when the URL matches a declared page, otherwise by URL. */
export function pageKey(url: string, pages: readonly PageSpec[]): string {
  try {
    const { pathname, search, hash } = new URL(url);
    return pages.find((page) => page.path === `${pathname}${search}${hash}`)?.name ?? url;
  } catch {
    return url;
  }
}

export function lighthouseSection(runs: readonly LighthouseRun[], pages: readonly PageSpec[]) {
  const lcpMs: Record<string, number> = {};
  const clsScore: Record<string, number> = {};
  for (const { url, lhr } of runs) {
    const key = pageKey(url, pages);
    const lcp = lhr.audits['largest-contentful-paint']?.numericValue;
    const cls = lhr.audits['cumulative-layout-shift']?.numericValue;
    if (lcp !== undefined) lcpMs[key] = Math.round(lcp);
    if (cls !== undefined) clsScore[key] = Number(cls.toFixed(3));
  }
  return { lcpMs, clsScore };
}

function readLighthouse(dir: string, pages: readonly PageSpec[]) {
  const manifest = readValidated(path.join(dir, 'manifest.json'), ManifestSchema);
  if (!manifest) return undefined;
  const runs = manifest
    .filter((entry) => entry.isRepresentativeRun !== false)
    .flatMap((entry): LighthouseRun[] => {
      // The manifest stores absolute paths of the machine that ran LHCI; artefacts may have moved since.
      const file = existsSync(entry.jsonPath) ? entry.jsonPath : path.join(dir, path.basename(entry.jsonPath));
      const lhr = readValidated(file, LhrSchema);
      return lhr ? [{ url: entry.url, lhr }] : [];
    });
  return runs.length > 0 ? lighthouseSection(runs, pages) : undefined;
}

// ---- Security (ZAP traditional JSON) --------------------------------------------------------------

const ZapAlertSchema = z.object({ pluginid: z.string(), riskcode: z.string() }).loose();
const ZapSiteSchema = z.object({ alerts: z.array(ZapAlertSchema).default([]) }).loose();
export const ZapReportSchema = z.object({ site: z.union([z.array(ZapSiteSchema), ZapSiteSchema]).optional() }).loose();
export type ZapReport = z.infer<typeof ZapReportSchema>;

const RISK = { high: '3', medium: '2', low: '1' } as const;

/** Untriaged = high or medium alerts whose plugin id has no decision in security/zap/rules.tsv. */
export function securitySection(reports: readonly ZapReport[], triaged: ReadonlySet<string>): RunSummary['security'] {
  if (reports.length === 0) return undefined;
  const alerts = reports.flatMap((report) => [report.site ?? []].flat().flatMap((site) => site.alerts));
  const at = (risk: string) => alerts.filter((alert) => alert.riskcode === risk);
  const serious = [...at(RISK.high), ...at(RISK.medium)];
  return {
    zapHigh: at(RISK.high).length,
    zapMedium: at(RISK.medium).length,
    zapLow: at(RISK.low).length,
    untriaged: serious.filter((alert) => !triaged.has(alert.pluginid)).length,
  };
}

/** Plugin ids listed in a ZAP rules file (tab-separated: id, IGNORE|WARN|FAIL, name). */
export function parseRulesTsv(text: string): Set<string> {
  return new Set(
    text
      .split(/\r?\n/)
      .map((line) => line.split('\t')[0]?.trim() ?? '')
      .filter((id) => /^\d+$/.test(id)),
  );
}

function readZap(dir: string): ZapReport[] {
  return ['zap-baseline.json', 'zap-api.json']
    .map((name) => readValidated(path.join(dir, name), ZapReportSchema))
    .filter((report): report is ZapReport => report !== undefined);
}

function readTriaged(file: string): Set<string> {
  return existsSync(file) ? parseRulesTsv(readFileSync(file, 'utf8')) : new Set();
}

// ---- Metadata --------------------------------------------------------------------------------------

export function runLinks(target: string, env: NodeJS.ProcessEnv): RunSummary['links'] {
  const pages = env.SG_PAGES_URL?.replace(/\/+$/, '');
  return {
    run: actionsRunUrl(env),
    allure: pages && `${pages}/allure/${target}/`,
    dashboard: pages && `${pages}/`,
  };
}

function git(...args: string[]): string | undefined {
  try {
    return execFileSync('git', args, { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return undefined;
  }
}

function describe(summary: RunSummary, out: string): string {
  const { functional: f, a11y, visual, performance: p, security: s } = summary;
  const line = (label: string, value: string | undefined) => `  ${label.padEnd(12)} ${value ?? 'not measured'}`;
  return [
    `Run summary ${summary.runId} → ${out}`,
    line('functional', f && `${f.passed} passed, ${f.failed} failed, ${f.flaky} flaky, ${f.skipped} skipped`),
    line('visual', visual && `${visual.snapshots} snapshots, ${visual.diffs} diffs`),
    line('a11y', a11y && `${a11y.pages} pages, ${a11y.newViolations} new violations`),
    line('performance', p && `search p95 ${p.searchP95Ms ?? '–'} ms, LCP ${JSON.stringify(p.lcpMs)}`),
    line('security', s && `ZAP high ${s.zapHigh}, medium ${s.zapMedium}, untriaged ${s.untriaged}`),
  ].join('\n');
}

// ---- Files -----------------------------------------------------------------------------------------

function jsonFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => path.join(dir, name));
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

if (require.main === module) runMain(main);
