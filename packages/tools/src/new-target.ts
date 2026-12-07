import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { REPO_ROOT } from '@shopguard/core';
import { ID_PATTERN, UsageError, runMain } from './lib/cli';

export const TEMPLATES_DIR = path.resolve(__dirname, '../templates');

/** Creates targets/<id> and docker/compose.<id>.yml from the templates; refuses to overwrite anything. */
async function main(argv: string[]): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: {
      name: { type: 'string' },
      'display-name': { type: 'string' },
      'base-url': { type: 'string', default: 'http://localhost:8080' },
    },
  });
  if (!values.name) throw new UsageError('--name is required, e.g. npm run new:target -- --name acme-shop');
  const options = { id: values.name, name: values['display-name'], baseURL: values['base-url'] };
  const created = await scaffoldTarget(options);

  const id = values.name;
  console.log(`✓ Created ${created.length} files:\n${created.map((file) => `  ${file}`).join('\n')}`);
  console.log(
    [
      '',
      'Next steps:',
      `  1. Pin the app in targets/${id}/sut.json: image, tag, digest and health path.`,
      `  2. npm install   (links @shopguard/target-${id} into the workspace)`,
      `  3. Check the ports in docker/compose.${id}.yml, then: npm run env:up -- --target ${id}`,
      `  4. SG_TARGET=${id} npm run test:generic`,
      `  5. Describe roles, pages and capabilities in targets/${id}/target.ts and implement auth.ts.`,
      '  See docs/adding-a-target.md for the full guide.',
    ].join('\n'),
  );
}

export interface ScaffoldOptions {
  id: string;
  name?: string;
  baseURL: string;
  /** Repository root to write into; injectable for tests. */
  root?: string;
  templatesDir?: string;
}

/** Returns the created files, relative to the root. */
export async function scaffoldTarget({
  id,
  name,
  baseURL,
  root = REPO_ROOT,
  templatesDir = TEMPLATES_DIR,
}: ScaffoldOptions) {
  if (!ID_PATTERN.test(id)) throw new UsageError(`--name must be a lower-case id such as acme-shop (got "${id}")`);
  const vars = templateVars(id, name ?? displayName(id), baseURL);

  const packDir = path.join(root, 'targets', id);
  const composeFile = path.join(root, 'docker', `compose.${id}.yml`);
  for (const existing of [packDir, composeFile].filter((p) => existsSync(p))) {
    throw new UsageError(`${path.relative(root, existing)} already exists; choose another --name`);
  }

  const files = (await readdir(path.join(templatesDir, 'target'), { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(path.join(templatesDir, 'target'), path.join(entry.parentPath, entry.name)));
  const writes = [
    ...files.map((file) => ({ from: path.join(templatesDir, 'target', file), to: path.join(packDir, file) })),
    { from: path.join(templatesDir, 'compose.yml.tmpl'), to: composeFile },
  ];
  for (const { from, to } of writes) {
    await mkdir(path.dirname(to), { recursive: true });
    await writeFile(to, substitute(await readFile(from, 'utf8'), vars), { encoding: 'utf8', flag: 'wx' });
  }
  return writes.map(({ to }) => path.relative(root, to).replaceAll('\\', '/')).sort();
}

export function templateVars(id: string, name: string, baseURL: string): Record<string, string> {
  let url: URL;
  try {
    url = new URL(baseURL);
  } catch {
    throw new UsageError(`--base-url must be a URL such as http://localhost:8080 (got "${baseURL}")`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new UsageError('--base-url must use http or https');
  const port = url.port || (url.protocol === 'https:' ? '443' : '80');
  return { __TARGET_ID__: id, __TARGET_NAME__: name, __BASE_URL__: url.origin, __PORT__: port };
}

export function substitute(text: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((out, [placeholder, value]) => out.replaceAll(placeholder, value), text);
}

/** acme-shop → Acme Shop */
export function displayName(id: string): string {
  return id
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

if (require.main === module) runMain(main);
