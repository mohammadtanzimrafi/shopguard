/**
 * k6 twin of @shopguard/core's assertAllowedHost (k6 has neither Node nor a URL global).
 * A load test may only be aimed at a host ShopGuard runs itself. Every scenario calls
 * allowedBaseUrl() in the init context, so a refused host aborts k6 before the first request.
 */

/** Same defaults as the core config: the local machine and the Compose service name. */
const DEFAULT_HOSTS = ['localhost', '127.0.0.1', 'sut'];

export function requireEnv(name) {
  const value = __ENV[name];
  if (!value)
    throw new Error(`${name} is not set. Start k6 through "npm run perf:k6", which sets it from the target pack.`);
  return value;
}

/** Comma-separated environment variable as a list, or the fallback when unset. */
export function listFromEnv(name, fallback = []) {
  const raw = __ENV[name];
  if (!raw) return fallback;
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function hostOf(url) {
  const match = /^https?:\/\/(?:[^@/?#]*@)?(\[[^\]]+\]|[^/:?#]+)(?::\d+)?(?:[/?#]|$)/i.exec(url);
  if (!match) throw new Error(`"${url}" is not an http(s) URL`);
  return normaliseHost(match[1]);
}

/** SG_BASE_URL without a trailing slash, after the exact-match allow-list check. */
export function allowedBaseUrl() {
  const baseUrl = requireEnv('SG_BASE_URL').replace(/\/+$/, '');
  const allowed = listFromEnv('SG_HEAVY_TOOL_HOSTS', DEFAULT_HOSTS).map(normaliseHost);
  const host = hostOf(baseUrl);
  if (!allowed.includes(host)) {
    throw new Error(
      `Refusing to load-test "${host}". Allowed hosts: ${allowed.join(', ')}. ` +
        'ShopGuard never load-tests a system it does not host.',
    );
  }
  return baseUrl;
}

function normaliseHost(host) {
  return host
    .trim()
    .toLowerCase()
    .replace(/^\[(.*)\]$/, '$1');
}
