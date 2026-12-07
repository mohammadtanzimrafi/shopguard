/**
 * Load profiles shared by every scenario, chosen with SG_K6_PROFILE.
 * - smoke: proves the script and the stack work (PR-sized, seconds).
 * - load: the expected peak, 25 virtual users (the search p95 goal is measured here).
 * - stress: steps past the expected peak to find the breaking point for the performance report.
 * - spike: a sudden burst and recovery.
 */
const PROFILES = {
  smoke: { executor: 'constant-vus', vus: 2, duration: '30s' },
  load: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '1m', target: 25 },
      { duration: '3m', target: 25 },
      { duration: '30s', target: 0 },
    ],
    gracefulRampDown: '30s',
  },
  stress: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '1m', target: 25 },
      { duration: '2m', target: 50 },
      { duration: '2m', target: 100 },
      { duration: '2m', target: 150 },
      { duration: '2m', target: 200 },
      { duration: '1m', target: 0 },
    ],
    gracefulRampDown: '30s',
  },
  spike: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '30s', target: 5 },
      { duration: '10s', target: 150 },
      { duration: '1m', target: 150 },
      { duration: '10s', target: 5 },
      { duration: '1m', target: 5 },
      { duration: '10s', target: 0 },
    ],
    gracefulRampDown: '10s',
  },
};

export const PROFILE_NAMES = Object.keys(PROFILES);

export function profileName() {
  const name = __ENV.SG_K6_PROFILE || 'smoke';
  if (!(name in PROFILES)) throw new Error(`Unknown SG_K6_PROFILE "${name}". Use one of: ${PROFILE_NAMES.join(', ')}.`);
  return name;
}

/** k6 `scenarios` option: one scenario, named after the profile, running the exported function `exec`. */
export function scenarios(exec = 'default') {
  const name = profileName();
  return { [name]: { ...PROFILES[name], exec, tags: { profile: name } } };
}
