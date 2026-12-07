import { currentTarget, expect, findKnownDefect, meta, pagesFor, test } from '@shopguard/core';
import { HEADER_RULES, skipReason } from '../support/header-rules';
import { openDeclaredPage, personaOf, settle, watchConsoleErrors } from '../support/pages';

const target = currentTarget();

test.describe(`${target.name}: declared pages`, () => {
  for (const spec of pagesFor(target, 'smoke')) {
    test(
      `${spec.name} loads without console errors`,
      meta({ story: 'US-33', tags: ['@generic', '@smoke'] }),
      async ({ pageAs }) => {
        const page = await pageAs(personaOf(spec));
        const consoleErrors = watchConsoleErrors(page, target.ui?.consoleErrorAllowList);

        const response = await openDeclaredPage(page, spec);
        await settle(page);

        expect(response?.status(), `status of ${spec.path}`).toBeLessThan(400);
        expect(consoleErrors, `console errors on ${spec.path}`).toEqual([]);
      },
    );
  }

  test(
    'the browser receives the security headers the shop sends',
    meta({ story: 'US-39', tags: ['@generic', '@security'] }),
    async ({ pageAs, config }) => {
      // The headers suite checks every rule over HTTP and reports known defects; here the rules the shop
      // meets must also hold for the document as a real browser receives it.
      const rules = HEADER_RULES.filter(
        (rule) =>
          rule.source === 'document' &&
          skipReason(rule, { baseURL: config.baseURL, hasApi: false }) === undefined &&
          findKnownDefect(target, `headers:${rule.header}`) === undefined,
      );
      test.skip(rules.length === 0, 'every document header rule is skipped or a known defect');
      const page = await pageAs('guest');

      const response = await page.goto('/');
      const headers = (await response?.allHeaders()) ?? {};

      const problems = rules.map((rule) => rule.problem(headers)).filter((problem) => problem !== undefined);
      expect(problems, 'security headers of / in the browser').toEqual([]);
    },
  );
});
