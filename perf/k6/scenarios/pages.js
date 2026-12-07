/**
 * Generic page load: requests the document of every page path in SG_PAGE_PATHS (comma-separated,
 * from the pack's declared pages). Measures the server side only; Lighthouse covers rendering.
 *
 *   npm run perf:k6 -- --scenario pages --profile smoke
 */
import { check, sleep } from 'k6';
import http from 'k6/http';
import { scenarios, profileName } from '../lib/profiles.js';
import { allowedBaseUrl, listFromEnv } from '../lib/safety.js';
import { SUMMARY_TREND_STATS, thresholdsFor } from '../thresholds.js';

const BASE_URL = allowedBaseUrl();
const PAGE_PATHS = listFromEnv('SG_PAGE_PATHS', ['/']);

export const options = {
  scenarios: scenarios(),
  thresholds: thresholdsFor(profileName(), ['page']),
  summaryTrendStats: SUMMARY_TREND_STATS,
  tags: { run: __ENV.SG_RUN_ID || 'local' },
};

export default function () {
  const path = PAGE_PATHS[(__VU + __ITER) % PAGE_PATHS.length];
  // The fragment of hash-routed SPA paths (/#/login) is not sent, so those resolve to the app shell.
  const res = http.get(`${BASE_URL}${path}`, { tags: { name: 'page', page: path } });
  check(res, { 'page answers 200': (r) => r.status === 200 });
  sleep(1);
}
