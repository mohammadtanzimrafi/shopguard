import { currentTarget, expect, meta, pagesFor, test } from '@shopguard/core';
import { brokenLinks, sameOriginLinks } from '../support/links';
import { openDeclaredPage, personaOf, settle } from '../support/pages';

const target = currentTarget();

test.describe(`${target.name}: links`, () => {
  for (const spec of pagesFor(target, 'smoke')) {
    test(
      `${spec.name} has no broken same-origin links`,
      meta({ story: 'US-33', tags: ['@generic'] }),
      async ({ pageAs, apiAs }) => {
        const persona = personaOf(spec);
        const page = await pageAs(persona);
        await openDeclaredPage(page, spec);
        // Links rendered after the first paint (menus, footers fed by the API) count too.
        await settle(page);

        const links = await sameOriginLinks(page);
        test.info().annotations.push({ type: 'links-checked', description: String(links.length) });

        expect(links.length, `no same-origin links found on ${spec.path}, so nothing was checked`).toBeGreaterThan(0);
        expect(await brokenLinks(await apiAs(persona), links), `broken links on ${spec.path}`).toEqual([]);
      },
    );
  }
});
