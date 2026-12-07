import { currentTarget, expect, hasCapability, meta, test } from '@shopguard/core';
import { HEADER_RULES, skipReason, type HeaderSource } from '../support/header-rules';
import { expectKnownDefect } from '../support/pages';

const target = currentTarget();
const sources: Record<HeaderSource, string> = { document: '/', api: target.sut.healthPath };

test.describe(`${target.name}: security headers`, () => {
  for (const rule of HEADER_RULES) {
    test(rule.title, meta({ story: 'US-39', tags: ['@generic', '@security'] }), async ({ request, config }) => {
      const reason = skipReason(rule, { baseURL: config.baseURL, hasApi: hasCapability(target, 'api') });
      test.skip(reason !== undefined, reason);
      expectKnownDefect(target, `headers:${rule.header}`);

      const response = await request.get(sources[rule.source]);

      expect(response.status(), `status of ${response.url()}`).toBeLessThan(400);
      expect(rule.problem(response.headers()), `headers of ${response.url()}`).toBeUndefined();
    });
  }
});
