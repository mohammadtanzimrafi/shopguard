import { setTimeout as delay } from 'node:timers/promises';
import { errorMessage } from '../util/files';

/** The app did not answer its health path in time. */
export class UnhealthyError extends Error {
  override readonly name = 'UnhealthyError';
}

/** Joins a base URL and an app path without dropping a base path prefix. */
export function joinUrl(baseURL: string, appPath: string): string {
  return `${baseURL.replace(/\/+$/, '')}${appPath.startsWith('/') ? '' : '/'}${appPath}`;
}

/** Polls a URL until it answers 2xx; after the timeout, throws UnhealthyError with the last problem seen. */
export async function waitForHealthy(url: string, timeoutMs = 120_000, intervalMs = 2_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let lastProblem = 'no response yet';
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
      if (response.ok) return;
      lastProblem = `HTTP ${response.status}`;
    } catch (error) {
      lastProblem = errorMessage(error);
    }
    await delay(intervalMs);
  }
  throw new UnhealthyError(`${url} was not healthy within ${Math.round(timeoutMs / 1000)}s (${lastProblem})`);
}
