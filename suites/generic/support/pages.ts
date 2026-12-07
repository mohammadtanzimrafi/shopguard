import type { Page, Response } from '@playwright/test';
import { knownDefect, findKnownDefect, type PageSpec, type Persona, type TargetPack } from '@shopguard/core';

/** Who opens a declared page: the persona it names, or a guest. */
export function personaOf(spec: PageSpec): Persona {
  return spec.persona ?? 'guest';
}

/** Opens a declared page and waits for its ready selector. Returns the main document response. */
export async function openDeclaredPage(page: Page, spec: PageSpec): Promise<Response | null> {
  const response = await page.goto(spec.path);
  if (spec.ready) await page.locator(spec.ready).first().waitFor();
  return response;
}

/**
 * Waits until data requests, web fonts and eager images have finished, so scans and screenshots see the
 * final page. Generic suites know nothing about an app's data, so network idle is the only signal
 * that late content (such as a CAPTCHA fetched after render) has arrived.
 */
export async function settle(page: Page): Promise<void> {
  // eslint-disable-next-line playwright/no-networkidle -- see above: no app-specific signal exists here
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  // Lazy images outside the viewport never load on their own, so only eager ones are awaited.
  await page.waitForFunction(() =>
    Array.from(document.images).every((image) => image.complete || image.loading === 'lazy'),
  );
}

/**
 * Collects console errors and uncaught page errors, ignoring messages the pack expects.
 * Attach it before navigating so nothing is missed.
 */
export function watchConsoleErrors(page: Page, allowList: readonly RegExp[] = []): string[] {
  const errors: string[] = [];
  const record = (text: string) => {
    if (!allowList.some((pattern) => pattern.test(text))) errors.push(text);
  };
  page.on('console', (message) => {
    if (message.type() === 'error') record(message.text());
  });
  page.on('pageerror', (error) => record(error.message));
  return errors;
}

/** Marks the running test as an expected failure when the pack lists a known defect for the key. */
export function expectKnownDefect(target: TargetPack, key: string): void {
  const defect = findKnownDefect(target, key);
  if (defect) knownDefect(defect);
}
