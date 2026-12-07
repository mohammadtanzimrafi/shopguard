/**
 * Juice Shop login under load: setup() registers a small pool of throwaway customers, then every
 * iteration signs one of them in (round-robin), as returning shoppers do.
 *
 *   npm run perf:k6 -- --scenario login --profile load
 */
import { sleep } from 'k6';
import { scenarios, profileName } from '../../../../perf/k6/lib/profiles.js';
import { allowedBaseUrl } from '../../../../perf/k6/lib/safety.js';
import { SUMMARY_TREND_STATS, thresholdsFor } from '../../../../perf/k6/thresholds.js';
import { k6Account, login, register } from './lib/session.js';

const BASE_URL = allowedBaseUrl();
const POOL_SIZE = 5;

export const options = {
  scenarios: scenarios(),
  thresholds: thresholdsFor(profileName(), ['login']),
  summaryTrendStats: SUMMARY_TREND_STATS,
  tags: { run: __ENV.SG_RUN_ID || 'local' },
};

export function setup() {
  // A per-execution nonce keeps e-mails unique when a run id is reused (re-runs, several flows per run).
  const nonce = Date.now().toString(36);
  const users = [];
  for (let n = 1; n <= POOL_SIZE; n++) {
    const account = k6Account('login', nonce, n);
    register(BASE_URL, account);
    users.push(account);
  }
  return { users };
}

export default function ({ users }) {
  login(BASE_URL, users[(__VU + __ITER) % users.length]);
  sleep(1);
}
