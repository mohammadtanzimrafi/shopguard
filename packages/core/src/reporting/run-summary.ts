import { z } from 'zod';

const count = z.number().int().nonnegative();

/**
 * run-summary.json: one file per run, built by the collector from every runner's JSON.
 * Allure, the dashboard, PR comments, Qase and chat all read from it.
 * Sections are optional because a PR run has no performance or security results.
 */
export const RunSummarySchema = z.object({
  schemaVersion: z.literal(1),
  runId: z.string().min(1),
  target: z.string().min(1),
  targetVersion: z.string().min(1),
  profile: z.string().min(1),
  commit: z.string(),
  branch: z.string().optional(),
  createdAt: z.iso.datetime(),
  functional: z
    .object({
      total: count,
      passed: count,
      failed: count,
      flaky: count,
      skipped: count,
      knownDefects: count,
      retries: count,
      durationSec: count,
      flakyRate: z.number().min(0).max(1),
      flakyTests: z.array(z.object({ title: z.string(), project: z.string(), retries: count })),
      slowest: z.array(z.object({ title: z.string(), project: z.string(), durationMs: count })),
    })
    .optional(),
  a11y: z.object({ pages: count, newViolations: count, baselineViolations: count }).optional(),
  visual: z.object({ snapshots: count, diffs: count }).optional(),
  performance: z
    .object({
      searchP95Ms: z.number().nonnegative().optional(),
      errorRate: z.number().min(0).max(1).optional(),
      lcpMs: z.record(z.string(), z.number().nonnegative()),
      clsScore: z.record(z.string(), z.number().nonnegative()).optional(),
    })
    .optional(),
  security: z.object({ zapHigh: count, zapMedium: count, zapLow: count, untriaged: count }).optional(),
  links: z.object({
    allure: z.string().optional(),
    report: z.string().optional(),
    run: z.string().optional(),
    dashboard: z.string().optional(),
  }),
});

export type RunSummary = z.infer<typeof RunSummarySchema>;
