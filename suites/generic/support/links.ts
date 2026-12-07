import type { APIRequestContext, Page } from '@playwright/test';
import { errorMessage } from '@shopguard/core';

/** Upper bound of links checked per page, so a link-heavy page cannot stall the run. */
export const MAX_LINKS_PER_PAGE = 50;

/**
 * Same-origin server URLs the page links to, without fragments and duplicates. Single-page-app
 * hash routes (`/#/about`) collapse to the document they live in; mailto:, tel: and javascript:
 * links are not HTTP and are skipped.
 */
export async function sameOriginLinks(page: Page): Promise<string[]> {
  const origin = new URL(page.url()).origin;
  const hrefs = await page
    .locator('a[href]')
    .evaluateAll((anchors) => anchors.map((a) => (a as HTMLAnchorElement).href));
  const urls = new Set<string>();
  for (const href of hrefs) {
    const url = new URL(href);
    if (url.origin !== origin) continue;
    url.hash = '';
    urls.add(url.toString());
  }
  return [...urls].slice(0, MAX_LINKS_PER_PAGE);
}

/** Links that answer with an error status (or not at all), as `<status> <url>` lines. */
export async function brokenLinks(request: APIRequestContext, urls: readonly string[]): Promise<string[]> {
  const results = await Promise.all(
    urls.map(async (url) => {
      try {
        const response = await request.get(url, { maxRedirects: 5 });
        return response.status() < 400 ? undefined : `${response.status()} ${url}`;
      } catch (error) {
        return `unreachable ${url}: ${errorMessage(error)}`;
      }
    }),
  );
  return results.filter((line) => line !== undefined);
}
