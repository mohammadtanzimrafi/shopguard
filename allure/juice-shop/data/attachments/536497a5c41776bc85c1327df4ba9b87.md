# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: suites/generic/headers/headers.spec.ts >> OWASP Juice Shop: security headers >> the API does not allow every origin
- Location: suites/generic/headers/headers.spec.ts:10:5

# Error details

```
Error: headers of http://localhost:3000/rest/admin/application-version

expect(received).toBeUndefined()

Received: "access-control-allow-origin is \"*\""
```

# Test source

```ts
  1  | import { currentTarget, expect, hasCapability, meta, test } from '@shopguard/core';
  2  | import { HEADER_RULES, skipReason, type HeaderSource } from '../support/header-rules';
  3  | import { expectKnownDefect } from '../support/pages';
  4  | 
  5  | const target = currentTarget();
  6  | const sources: Record<HeaderSource, string> = { document: '/', api: target.sut.healthPath };
  7  | 
  8  | test.describe(`${target.name}: security headers`, () => {
  9  |   for (const rule of HEADER_RULES) {
  10 |     test(rule.title, meta({ story: 'US-39', tags: ['@generic', '@security'] }), async ({ request, config }) => {
  11 |       const reason = skipReason(rule, { baseURL: config.baseURL, hasApi: hasCapability(target, 'api') });
  12 |       test.skip(reason !== undefined, reason);
  13 |       expectKnownDefect(target, `headers:${rule.header}`);
  14 | 
  15 |       const response = await request.get(sources[rule.source]);
  16 | 
  17 |       expect(response.status(), `status of ${response.url()}`).toBeLessThan(400);
> 18 |       expect(rule.problem(response.headers()), `headers of ${response.url()}`).toBeUndefined();
     |                                                                                ^ Error: headers of http://localhost:3000/rest/admin/application-version
  19 |     });
  20 |   }
  21 | });
  22 | 
```