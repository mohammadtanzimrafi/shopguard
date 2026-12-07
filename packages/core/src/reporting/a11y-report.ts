import { z } from 'zod';

/** One axe rule that fails on a page, with the number of elements that break it. */
export const A11yFindingSchema = z.object({
  id: z.string().min(1),
  impact: z.string().nullable(),
  help: z.string(),
  nodes: z.number().int().nonnegative(),
});

/**
 * Report the generic a11y suite writes per page to reports/a11y/<target>-<page>.json and the run
 * collector reads. One schema for both sides, so writer and reader cannot drift apart.
 */
export const A11yReportSchema = z.object({
  target: z.string().min(1),
  page: z.string().min(1),
  url: z.string(),
  violations: z.array(A11yFindingSchema),
  /** Rule ids that are not in the baseline or have more violating nodes than it allows. */
  newViolations: z.array(z.string()),
  /** Rules that still violate but are accepted by the baseline. */
  baselineViolations: z.number().int().nonnegative(),
});

export type A11yFinding = z.infer<typeof A11yFindingSchema>;
export type A11yReport = z.infer<typeof A11yReportSchema>;
