import { currentTarget, expect, meta, pagesFor, requireCapability, test } from '@shopguard/core';
import { openDeclaredPage, personaOf, settle } from '../support/pages';

const target = currentTarget();
// Transient overlays are removed, not masked: a toast that may or may not appear must not shift the layout.
const transient = target.ui?.transientSelectors ?? [];
const hideTransient = transient.map((selector) => `${selector} { display: none !important; }`).join('\n');
// Fonts and anti-aliasing differ by OS, so baselines come only from the Playwright Linux image (R7).
const comparable = process.platform === 'linux' || process.env.SG_VISUAL_ANY_OS === '1';

test.describe(`${target.name}: visual layout`, () => {
  test.beforeEach(() => {
    requireCapability(target, 'visual');
    test.skip(!comparable, 'Visual baselines are Linux-only; set SG_VISUAL_ANY_OS=1 to compare on this OS anyway');
  });

  for (const spec of pagesFor(target, 'visual')) {
    test(
      `${spec.name} matches its baseline`,
      meta({ story: 'US-36', tags: ['@generic', '@visual'] }),
      async ({ pageAs }) => {
        const page = await pageAs(personaOf(spec));
        await openDeclaredPage(page, spec);
        await settle(page);

        await page.addStyleTag({ content: hideTransient });
        const mask = (spec.masks ?? []).map((selector) => page.locator(selector));
        await expect(page).toHaveScreenshot(`${spec.name}.png`, { fullPage: true, mask });
      },
    );
  }
});
