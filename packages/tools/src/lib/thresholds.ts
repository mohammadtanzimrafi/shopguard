import { existsSync } from 'node:fs';
import path from 'node:path';
import { fromRoot, readJsonSync, type RunSummary } from '@shopguard/core';
import { z } from 'zod';
import { UsageError } from './cli';

const count = z.number().int().nonnegative();
const rate = z.number().min(0).max(1);
const ms = z.number().positive();

/** One versioned file per area under thresholds/; a change to a limit is a reviewed change. */
export const ThresholdsSchema = z.object({
  functional: z.object({ maxFailed: count, maxFlakyRate: rate }),
  a11y: z.object({ maxNewViolations: count }),
  visual: z.object({ maxDiffs: count }),
  performance: z.object({ searchP95Ms: ms, maxErrorRate: rate, lcpMs: ms }),
  security: z.object({ maxZapHigh: count, maxUntriaged: count }),
});
export type Thresholds = z.infer<typeof ThresholdsSchema>;

export const AREAS = ['functional', 'a11y', 'visual', 'performance', 'security'] as const;
export type Area = (typeof AREAS)[number];
export type AreaStatus = 'pass' | 'fail' | 'not-measured';

export const BreachSchema = z.object({
  area: z.enum(AREAS),
  metric: z.string(),
  actual: z.number(),
  limit: z.number(),
});
export type Breach = z.infer<typeof BreachSchema>;

export interface Check extends Breach {
  passed: boolean;
}

export interface Evaluation {
  checks: Check[];
  breaches: Breach[];
  areas: Record<Area, AreaStatus>;
}

export function loadThresholds(dir = fromRoot('thresholds')): Thresholds {
  const raw = Object.fromEntries(
    AREAS.map((area) => {
      const file = path.join(dir, `${area}.json`);
      if (!existsSync(file)) throw new UsageError(`Missing thresholds file ${file}`);
      return [area, readJsonSync(file)];
    }),
  );
  const parsed = ThresholdsSchema.safeParse(raw);
  if (!parsed.success) throw new UsageError(`Invalid thresholds in ${dir}:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** Compares every measured metric with its limit. Sections a run did not produce are not measured, not failed. */
export function evaluate(summary: RunSummary, thresholds: Thresholds): Evaluation {
  const measured = limitsFor(summary, thresholds);
  const checks = AREAS.flatMap((area) =>
    (measured[area] ?? []).map(([metric, actual, limit]) => ({ area, metric, actual, limit, passed: actual <= limit })),
  );
  const breaches = checks
    .filter((c) => !c.passed)
    .map(({ area, metric, actual, limit }) => ({ area, metric, actual, limit }));
  const areas = Object.fromEntries(
    AREAS.map((area) => {
      const own = checks.filter((c) => c.area === area);
      const status: AreaStatus = own.length === 0 ? 'not-measured' : own.every((c) => c.passed) ? 'pass' : 'fail';
      return [area, status];
    }),
  ) as Record<Area, AreaStatus>;
  return { checks, breaches, areas };
}

type Limit = [metric: string, actual: number, limit: number];

function limitsFor(summary: RunSummary, t: Thresholds): Partial<Record<Area, Limit[]>> {
  const { functional: f, a11y, visual, performance: p, security: s } = summary;
  return {
    functional: f && [
      ['failed', f.failed, t.functional.maxFailed],
      ['flakyRate', f.flakyRate, t.functional.maxFlakyRate],
    ],
    a11y: a11y && [['newViolations', a11y.newViolations, t.a11y.maxNewViolations]],
    visual: visual && [['diffs', visual.diffs, t.visual.maxDiffs]],
    performance: p && [
      ...optional('searchP95Ms', p.searchP95Ms, t.performance.searchP95Ms),
      ...optional('errorRate', p.errorRate, t.performance.maxErrorRate),
      ...Object.entries(p.lcpMs).map(([page, value]): Limit => [`lcpMs.${page}`, value, t.performance.lcpMs]),
    ],
    security: s && [
      ['zapHigh', s.zapHigh, t.security.maxZapHigh],
      ['untriaged', s.untriaged, t.security.maxUntriaged],
    ],
  };
}

const optional = (metric: string, actual: number | undefined, limit: number): Limit[] =>
  actual === undefined ? [] : [[metric, actual, limit]];
