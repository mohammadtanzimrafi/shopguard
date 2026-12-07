import type { z } from 'zod';

export class SchemaMismatchError extends Error {
  override readonly name = 'SchemaMismatchError';
}

/**
 * Validates data against a Zod contract and returns the parsed value.
 * On mismatch it throws an error listing every failing path with what was received.
 */
export function expectSchema<S extends z.ZodType>(schema: S, data: unknown, label = 'response'): z.output<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => {
    const where = issue.path.length > 0 ? issue.path.map(String).join('.') : '(root)';
    return `  ✗ ${where}: ${issue.message}\n      received: ${preview(valueAt(data, issue.path))}`;
  });
  throw new SchemaMismatchError(`${label} does not match its contract:\n${lines.join('\n')}`);
}

function valueAt(data: unknown, path: ReadonlyArray<PropertyKey>): unknown {
  let current = data;
  for (const key of path) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<PropertyKey, unknown>)[key];
  }
  return current;
}

export function preview(value: unknown, max = 160): string {
  if (value === undefined) return 'undefined';
  const text = typeof value === 'string' ? JSON.stringify(value) : (JSON.stringify(value) ?? String(value));
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
