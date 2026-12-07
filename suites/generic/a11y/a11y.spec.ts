import { currentTarget, expect, meta, pagesFor, requireCapability, test } from '@shopguard/core';
import { annotate, audit } from '../support/a11y';
import { openDeclaredPage, personaOf, settle } from '../support/pages';

const target = currentTarget();
const pages = pagesFor(target, 'a11y');
const update = process.env.SG_A11Y_UPDATE_BASELINE === '1';

test.describe(`${target.name}: accessibility (WCAG 2.2 AA)`, () => {
  // An update rewrites one shared baseline file, so the pages are then scanned one after another.
  test.describe.configure({ mode: update ? 'default' : 'parallel' });

  test.beforeEach(() => requireCapability(target, 'a11y'));

  for (const spec of pages) {
    test(
      `${spec.name} has no new WCAG violations`,
      meta({ story: 'US-34', tags: ['@generic', '@a11y'] }),
      async ({ pageAs }, testInfo) => {
        const page = await pageAs(personaOf(spec));
        await openDeclaredPage(page, spec);
        await settle(page);

        const { report, violations, comparison } = await audit(page, {
          target,
          page: spec.name,
          scannedPages: pages.map(({ name }) => name),
          update,
        });
        await testInfo.attach('axe-violations.json', {
          body: JSON.stringify(violations, null, 2),
          contentType: 'application/json',
        });
        annotate(testInfo, target, comparison);

        const details = report.violations.filter(({ id }) => report.newViolations.includes(id));
        expect(details, `violations on ${spec.path} beyond suites/generic/a11y/baselines/${target.id}.json`).toEqual(
          [],
        );
      },
    );
  }
});
