export class UnsafeHostError extends Error {
  override readonly name = 'UnsafeHostError';
}

/**
 * Guards load and active security tools (k6, ZAP, Lighthouse). They may only be aimed at hosts
 * ShopGuard runs itself; widening the list is a reviewed config change (SG_HEAVY_TOOL_HOSTS).
 * Matching is exact: "localhost.example.com" is not "localhost".
 */
export function assertAllowedHost(target: string, allowList: readonly string[]): URL {
  let url: URL;
  try {
    url = new URL(target);
  } catch {
    throw new UnsafeHostError(`"${target}" is not a valid URL`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new UnsafeHostError(`Only http and https targets are allowed, got ${url.protocol}`);
  }
  const host = normaliseHost(url.hostname);
  const allowed = allowList.map(normaliseHost);
  if (!allowed.includes(host)) {
    throw new UnsafeHostError(
      `Refusing to aim a heavy tool at "${host}". Allowed hosts: ${allowed.join(', ')}. ` +
        'ShopGuard never load-tests or actively scans a system it does not host.',
    );
  }
  return url;
}

function normaliseHost(host: string): string {
  return host
    .trim()
    .toLowerCase()
    .replace(/^\[(.*)\]$/, '$1');
}
