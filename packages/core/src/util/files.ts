import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Absolute path of the repository root (packages/core/src/util → four levels up). */
export const REPO_ROOT = path.resolve(__dirname, '../../../..');

export function fromRoot(...segments: string[]): string {
  return path.resolve(REPO_ROOT, ...segments);
}

export async function writeJson(file: string, data: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

export function readJsonSync<T = unknown>(file: string): T | undefined {
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : undefined;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
