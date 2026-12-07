/** Which response a rule reads: the shop's HTML document or an API (the pack's health endpoint). */
export type HeaderSource = 'document' | 'api';
export type Headers = Record<string, string>;

export interface HeaderRule {
  /** Header the rule is about; known defects match it as `headers:<header>`. */
  header: string;
  title: string;
  source: HeaderSource;
  /** Rules such as HSTS only mean something over HTTPS. */
  httpsOnly?: boolean;
  /** Why the headers break the rule, or undefined when they comply. */
  problem(headers: Headers): string | undefined;
}

const checkHeader = (header: string, headers: Headers, valid: (value: string) => boolean, expected: string) => {
  const value = headers[header];
  if (value === undefined) return `${header} is missing (expected ${expected})`;
  return valid(value) ? undefined : `${header} is "${value}" (expected ${expected})`;
};

const nosniff = (headers: Headers) =>
  checkHeader('x-content-type-options', headers, (value) => value.toLowerCase() === 'nosniff', '"nosniff"');

/** Baseline headers every shop should send (OWASP Secure Headers Project). Playwright lower-cases header names. */
export const HEADER_RULES: readonly HeaderRule[] = [
  {
    header: 'content-security-policy',
    title: 'the page sends a Content-Security-Policy',
    source: 'document',
    problem: (headers) => checkHeader('content-security-policy', headers, (value) => value.trim() !== '', 'a policy'),
  },
  {
    header: 'x-content-type-options',
    title: 'the page forbids MIME sniffing',
    source: 'document',
    problem: nosniff,
  },
  {
    header: 'x-content-type-options',
    title: 'API responses forbid MIME sniffing',
    source: 'api',
    problem: nosniff,
  },
  {
    header: 'x-frame-options',
    title: 'other sites cannot frame the page',
    source: 'document',
    problem: (headers) =>
      /frame-ancestors/i.test(headers['content-security-policy'] ?? '')
        ? undefined
        : checkHeader('x-frame-options', headers, (value) => /^(deny|sameorigin)$/i.test(value), 'DENY or SAMEORIGIN'),
  },
  {
    header: 'referrer-policy',
    title: 'the page sets a Referrer-Policy',
    source: 'document',
    problem: (headers) =>
      checkHeader(
        'referrer-policy',
        headers,
        (value) => !/^unsafe-url$/i.test(value),
        'a policy other than unsafe-url',
      ),
  },
  {
    header: 'access-control-allow-origin',
    title: 'the API does not allow every origin',
    source: 'api',
    problem: (headers) =>
      headers['access-control-allow-origin'] === '*' ? 'access-control-allow-origin is "*"' : undefined,
  },
  {
    header: 'strict-transport-security',
    title: 'the page enforces HTTPS with HSTS',
    source: 'document',
    httpsOnly: true,
    problem: (headers) =>
      checkHeader(
        'strict-transport-security',
        headers,
        (value) => /max-age=[1-9]\d*/i.test(value),
        'a non-zero max-age',
      ),
  },
];

/** Why a rule does not apply to this shop, or undefined when it does. */
export function skipReason(rule: HeaderRule, shop: { baseURL: string; hasApi: boolean }): string | undefined {
  if (rule.httpsOnly && new URL(shop.baseURL).protocol !== 'https:') return `${rule.header} applies only over HTTPS`;
  if (rule.source === 'api' && !shop.hasApi) return 'the pack declares no API';
  return undefined;
}
