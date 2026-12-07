import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import type { BrowserContext, TestInfo } from '@playwright/test';

/**
 * Names whose values never leave the runner: credentials, tokens, session ids, card data, and the bare
 * current/new/repeat fields that password-change forms send (Juice Shop puts them in the query string).
 */
const SECRET_NAME = /pass(word)?|pwd|token|secret|answer|auth|cookie|session|card|cvv|^bid$|^(current|new|repeat)$/i;
const MASK = '***';

interface HarNameValue {
  name: string;
  value: string;
}
interface HarMessage {
  url?: string;
  headers?: HarNameValue[];
  cookies?: HarNameValue[];
  queryString?: HarNameValue[];
  postData?: { mimeType?: string; text?: string; params?: HarNameValue[] };
}
interface Har {
  log: { entries: Array<{ request: HarMessage; response: HarMessage }> };
}

/**
 * Masks Authorization headers, cookies and secret-looking fields so a HAR can be attached
 * to the public Allure report. Traces of throwaway users still stay out of public artefacts.
 */
export function sanitizeHar<T extends Har>(har: T): T {
  for (const { request, response } of har.log.entries) {
    for (const message of [request, response]) {
      maskPairs(message.headers);
      message.cookies?.forEach((cookie) => (cookie.value = MASK));
      maskPairs(message.queryString);
      maskPairs(message.postData?.params);
      if (message.url) message.url = maskUrl(message.url);
      if (message.postData?.text) message.postData.text = maskBody(message.postData.text, message.postData.mimeType);
    }
  }
  return har;
}

function maskPairs(pairs?: HarNameValue[]): void {
  pairs?.forEach((pair) => {
    if (SECRET_NAME.test(pair.name)) pair.value = MASK;
  });
}

function maskUrl(raw: string): string {
  try {
    const url = new URL(raw);
    for (const key of [...url.searchParams.keys()]) if (SECRET_NAME.test(key)) url.searchParams.set(key, MASK);
    return url.toString();
  } catch {
    return raw;
  }
}

/** key=value pairs joined by &, as an HTML form posts them. Plain text such as "a b" is not one. */
const FORM_BODY = /^[^=&\s]+=[^&\s]*(?:&[^=&\s]+=[^&\s]*)*$/;

/** Masks secret fields of a JSON or form body; any other text is left exactly as it was sent. */
function maskBody(text: string, mimeType = ''): string {
  try {
    return JSON.stringify(maskJson(JSON.parse(text)));
  } catch {
    if (!mimeType.includes('x-www-form-urlencoded') && !FORM_BODY.test(text)) return text;
    const params = new URLSearchParams(text);
    for (const key of [...params.keys()]) if (SECRET_NAME.test(key)) params.set(key, MASK);
    return params.toString();
  }
}

function maskJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(maskJson);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, SECRET_NAME.test(key) ? MASK : maskJson(child)]),
    );
  }
  return value;
}

export interface OpenedContext {
  label: string;
  context: BrowserContext;
  harPath?: string;
  console: string[];
}

/** Records console output and page errors of a context, for failure evidence. */
export function captureConsole(context: BrowserContext): string[] {
  const lines: string[] = [];
  context.on('console', (message) => lines.push(`[${message.type()}] ${message.text()}`));
  context.on('weberror', (error) => lines.push(`[pageerror] ${error.error().message}`));
  return lines;
}

/** Closes contexts (which flushes HAR files) and, when the test failed, attaches sanitized evidence. */
export async function closeWithEvidence(opened: readonly OpenedContext[], testInfo: TestInfo): Promise<void> {
  // One context that fails to close must not cost the others their evidence or leave HAR files behind.
  const closed = await Promise.allSettled(opened.map(({ context }) => context.close()));
  const problems: unknown[] = closed.flatMap((result) => (result.status === 'rejected' ? [result.reason] : []));
  const failed = testInfo.status !== testInfo.expectedStatus;
  for (const entry of opened) {
    try {
      if (failed) await attachEvidence(entry, testInfo);
    } catch (error) {
      problems.push(error);
    } finally {
      if (entry.harPath) await rm(entry.harPath, { force: true });
    }
  }
  if (problems.length > 0) throw problems[0];
}

async function attachEvidence({ label, console, harPath }: OpenedContext, testInfo: TestInfo): Promise<void> {
  if (console.length > 0) {
    await testInfo.attach(`console-${label}.log`, { body: console.join('\n'), contentType: 'text/plain' });
  }
  if (!harPath || !existsSync(harPath)) return;
  const har = sanitizeHar(JSON.parse(await readFile(harPath, 'utf8')) as Har);
  await testInfo.attach(`network-${label}.har`, {
    body: JSON.stringify(har, null, 2),
    contentType: 'application/json',
  });
}
