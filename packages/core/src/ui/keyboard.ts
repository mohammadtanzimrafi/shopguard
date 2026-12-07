import type { Locator } from '@playwright/test';

/**
 * Presses Tab until the target (or something inside it) has focus, proving it is reachable in tab order.
 * Fails after maxPresses, so an unreachable control or a keyboard trap shows up as a test failure.
 */
export async function tabTo(target: Locator, maxPresses = 60): Promise<void> {
  const page = target.page();
  for (let press = 0; press <= maxPresses; press++) {
    const focused = await target.evaluate((element) => element.contains(document.activeElement));
    if (focused) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Not reachable with ${maxPresses} Tab presses: ${target.toString()}`);
}
