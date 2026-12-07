import { randomBytes } from 'node:crypto';

/** Reserved test domain (RFC 2606 style): mail to it can never reach a real person. */
export const TEST_EMAIL_DOMAIN = 'shopguard.test';

/** Worker accounts: sg+<runId>-w<worker>-<n>@shopguard.test, so every record traces back to its run and worker. */
export function accountEmail(runId: string, workerIndex: number, sequence: number): string {
  return `sg+${runId}-w${workerIndex}-${sequence}@${TEST_EMAIL_DOMAIN}`;
}

/** A one-off address for tests that register through the UI themselves. */
export function uniqueEmail(label = 'user'): string {
  const runId = process.env.SG_RUN_ID ?? 'adhoc';
  return `sg+${runId}-${label}-${uniqueSuffix()}@${TEST_EMAIL_DOMAIN}`;
}

export function uniqueSuffix(bytes = 4): string {
  return randomBytes(bytes).toString('hex');
}

/** Meets common shop password rules: upper, lower, digit and symbol, 14 characters. */
export function strongPassword(): string {
  return `Sg-${uniqueSuffix(4)}!Aa9`;
}
