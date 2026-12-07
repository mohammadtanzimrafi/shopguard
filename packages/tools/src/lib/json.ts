import { existsSync } from 'node:fs';
import { errorMessage, readJsonSync } from '@shopguard/core';
import { z } from 'zod';
import { UsageError, displayPath } from './cli';

/** Reads and validates a JSON file. A missing file is undefined; bad JSON or a wrong shape stops the tool. */
export function readValidated<S extends z.ZodType>(file: string, schema: S): z.output<S> | undefined {
  if (!existsSync(file)) return undefined;
  let data: unknown;
  try {
    data = readJsonSync(file);
  } catch (error) {
    throw new UsageError(`${displayPath(file)} is not valid JSON: ${errorMessage(error)}`);
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new UsageError(`${displayPath(file)} has an unexpected shape:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

/** Like readValidated, for a file the tool cannot work without; `hint` says how to produce it. */
export function requireValidated<S extends z.ZodType>(file: string, schema: S, hint: string): z.output<S> {
  const data = readValidated(file, schema);
  if (data === undefined) throw new UsageError(`${displayPath(file)} not found. ${hint}`);
  return data;
}
