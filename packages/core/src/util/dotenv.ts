import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

/** KEY=value pairs of a .env file, or none when the file does not exist. */
export function readDotEnv(file: string): Record<string, string> {
  return existsSync(file) ? (parseEnv(readFileSync(file, 'utf8')) as Record<string, string>) : {};
}
