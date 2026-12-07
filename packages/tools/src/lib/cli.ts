import path from 'node:path';
import { ConfigError, REPO_ROOT, TargetError, UnhealthyError, UnsafeHostError, errorMessage } from '@shopguard/core';

/** A mistake in how a tool was called or set up: reported in one line, without a stack trace. */
export class UsageError extends Error {
  override readonly name = 'UsageError';
}

const USER_ERRORS = [UsageError, ConfigError, TargetError, UnhealthyError, UnsafeHostError];

export function isUserError(error: unknown): boolean {
  if (USER_ERRORS.some((type) => error instanceof type)) return true;
  // node:util parseArgs reports bad flags with ERR_PARSE_ARGS_* codes.
  return String((error as NodeJS.ErrnoException | undefined)?.code ?? '').startsWith('ERR_PARSE_ARGS');
}

/** Runs a tool's main function with the process arguments; a numeric result becomes the exit code. */
export function runMain(main: (argv: string[]) => Promise<unknown>): void {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = typeof code === 'number' ? code : 0;
    },
    (error: unknown) => {
      console.error(isUserError(error) ? `✗ ${errorMessage(error)}` : error);
      process.exitCode = 1;
    },
  );
}

/** Narrows an argument to one of the allowed values. */
export function oneOf<T extends string>(label: string, value: string, allowed: readonly T[]): T {
  if ((allowed as readonly string[]).includes(value)) return value as T;
  throw new UsageError(`${label} must be one of ${allowed.join(', ')} (got "${value}")`);
}

export const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

/** A path as users should read it: repository-relative inside the repository, absolute elsewhere. */
export function displayPath(file: string): string {
  const relative = path.relative(REPO_ROOT, file);
  const inside = relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
  return inside ? relative.split(path.sep).join('/') : file;
}
