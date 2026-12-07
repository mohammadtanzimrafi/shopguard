import type { APIRequestContext, APIResponse } from '@playwright/test';

export interface HtmlForm {
  /** Absolute URL the form posts to. */
  action: string;
  /** Hidden inputs (flags such as submitLogin, redirect targets, tokens) with their values. */
  hidden: Record<string, string>;
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&lt;': '<',
  '&gt;': '>',
};

const decode = (text: string) => text.replace(/&(?:amp|quot|#0?39|lt|gt);/g, (entity) => ENTITIES[entity] ?? entity);

function attribute(tag: string, name: string): string | undefined {
  const value = new RegExp(`\\s${name}="([^"]*)"`, 'i').exec(tag)?.[1];
  return value === undefined ? undefined : decode(value);
}

/**
 * Reads one server-rendered form by id. Only that form's hidden inputs are taken: the page holds
 * other forms (the search widget posts `controller=search`) that must not leak into the submission.
 */
export function readForm(html: string, id: string, pageUrl: string): HtmlForm {
  const form = new RegExp(`<form\\b[^>]*\\sid="${id}"[^>]*>([\\s\\S]*?)</form>`, 'i').exec(html);
  if (!form) throw new Error(`Form #${id} not found on ${pageUrl}`);
  const openingTag = form[0].slice(0, form[0].indexOf('>') + 1);
  const hidden: Record<string, string> = {};
  for (const [input] of (form[1] ?? '').matchAll(/<input\b[^>]*>/gi)) {
    const name = attribute(input, 'name');
    if (name && attribute(input, 'type')?.toLowerCase() === 'hidden') hidden[name] = attribute(input, 'value') ?? '';
  }
  return { action: new URL(attribute(openingTag, 'action') || pageUrl, pageUrl).toString(), hidden };
}

/**
 * Submits a form the way a browser would: loads its page for the hidden fields, then posts them with
 * the given values. Redirects are not followed, so the caller can tell success (a redirect) from a
 * re-rendered form with errors.
 */
export async function submitForm(
  api: APIRequestContext,
  pagePath: string,
  formId: string,
  values: Record<string, string>,
): Promise<APIResponse> {
  const page = await api.get(pagePath);
  const form = readForm(await page.text(), formId, page.url());
  return api.post(form.action, { form: { ...form.hidden, ...values }, maxRedirects: 0 });
}

/** The first error message the theme shows next to a form, for failure messages. */
export function formError(html: string): string {
  const alert = /class="[^"]*(?:alert-danger|help-block)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|ul|section)>/i.exec(html)?.[1];
  if (!alert) return 'no error message shown';
  return decode(alert.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}
