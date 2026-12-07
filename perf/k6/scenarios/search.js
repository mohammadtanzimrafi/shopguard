/**
 * Generic search load: any target whose pack declares perf.search. The runner passes the endpoint as
 * SG_SEARCH_PATH, SG_SEARCH_PARAM and SG_SEARCH_TERMS, so this script knows nothing about the app.
 *
 *   npm run perf:k6 -- --scenario search --profile load
 */
import { check, sleep } from 'k6';
import http from 'k6/http';
import { scenarios, profileName } from '../lib/profiles.js';
import { allowedBaseUrl, listFromEnv, requireEnv } from '../lib/safety.js';
import { SUMMARY_TREND_STATS, thresholdsFor } from '../thresholds.js';

const BASE_URL = allowedBaseUrl();
const SEARCH_PATH = requireEnv('SG_SEARCH_PATH');
const QUERY_PARAM = __ENV.SG_SEARCH_PARAM || 'q';
const TERMS = listFromEnv('SG_SEARCH_TERMS', ['a']);

export const options = {
  scenarios: scenarios(),
  thresholds: thresholdsFor(profileName(), ['search']),
  summaryTrendStats: SUMMARY_TREND_STATS,
  tags: { run: __ENV.SG_RUN_ID || 'local' },
};

export default function () {
  const term = TERMS[(__VU + __ITER) % TERMS.length];
  const res = http.get(`${BASE_URL}${SEARCH_PATH}?${QUERY_PARAM}=${encodeURIComponent(term)}`, {
    tags: { name: 'search' },
  });
  check(res, { 'search answers 200': (r) => r.status === 200 });
  sleep(1);
}
