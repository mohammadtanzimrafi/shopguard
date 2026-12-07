/** Juice Shop account helpers for k6 flows: throwaway customers registered through the public API. */
import { check, fail } from 'k6';
import http from 'k6/http';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Same pattern as the functional suites (sg+<run>-…@shopguard.test), so k6 users are easy to spot and purge. */
export function k6Account(flow, nonce, n) {
  const runId = __ENV.SG_RUN_ID || 'local';
  return { email: `sg+k6-${runId}-${flow}-${nonce}-${n}@shopguard.test`, password: `Sg-${nonce}-${n}!Aa9` };
}

/** Throws (fail) on anything but 201, which aborts setup() or the current iteration. */
export function register(baseUrl, account) {
  const body = {
    email: account.email,
    password: account.password,
    passwordRepeat: account.password,
    securityQuestion: { id: 2 },
    securityAnswer: 'ShopGuard',
  };
  const res = http.post(`${baseUrl}/api/Users`, JSON.stringify(body), {
    headers: JSON_HEADERS,
    tags: { name: 'register' },
  });
  if (!check(res, { 'register answers 201': (r) => r.status === 201 })) {
    fail(`Could not register ${account.email}: HTTP ${res.status}`);
  }
}

/** Signs in and returns { token, basketId }, or undefined when the login check fails. */
export function login(baseUrl, account) {
  const res = http.post(`${baseUrl}/rest/user/login`, JSON.stringify(account), {
    headers: JSON_HEADERS,
    tags: { name: 'login' },
  });
  const ok = check(res, {
    'login answers 200 with a token': (r) => r.status === 200 && Boolean(r.json('authentication.token')),
  });
  if (!ok) return undefined;
  return { token: res.json('authentication.token'), basketId: res.json('authentication.bid') };
}

export function authHeaders(token) {
  return { ...JSON_HEADERS, Authorization: `Bearer ${token}` };
}
