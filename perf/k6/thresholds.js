/**
 * Pass/fail limits for every k6 scenario. The numbers match thresholds/performance.json, which the
 * collector applies to the exported summary; here they make k6 itself exit non-zero on a breach.
 */
export const LIMITS = { p95Ms: 800, errorRate: 0.01, checkRate: 0.99 };

/**
 * Smoke runs on a cold, shared CI runner with two users: its durations are recorded but held to a looser
 * limit. Stress and spike keep the real limit on purpose: where they turn red is the breaking point.
 */
const P95_BY_PROFILE = { smoke: 2000, load: LIMITS.p95Ms, stress: LIMITS.p95Ms, spike: LIMITS.p95Ms };

/** Percentiles kept in the --summary-export file the collector reads. */
export const SUMMARY_TREND_STATS = ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'];

/**
 * Thresholds for a profile: an error-rate and a check-rate limit for the whole run, plus a p95 limit per
 * named request. A threshold on `http_req_duration{name:<name>}` also makes k6 export that sub-metric,
 * e.g. `http_req_duration{name:search}` → `p(95)` in reports/k6/search-<profile>.json.
 */
export function thresholdsFor(profile, requestNames) {
  const p95 = P95_BY_PROFILE[profile] ?? LIMITS.p95Ms;
  const thresholds = {
    http_req_failed: [`rate<${LIMITS.errorRate}`],
    checks: [`rate>${LIMITS.checkRate}`],
  };
  for (const name of requestNames) {
    thresholds[`http_req_duration{name:${name}}`] = [`p(95)<${p95}`];
  }
  return thresholds;
}
