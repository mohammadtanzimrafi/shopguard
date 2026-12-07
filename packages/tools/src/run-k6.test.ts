import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { REPO_ROOT } from '@shopguard/core';
import { k6Command, k6Env, listScenarios, perfPagePaths, resolveScenario } from './run-k6';

async function scenarioRoot(): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'sg-k6-'));
  for (const file of [
    'perf/k6/scenarios/search.js',
    'perf/k6/scenarios/pages.js',
    'targets/demo/perf/k6/search.js',
    'targets/demo/perf/k6/login.js',
  ]) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), 'export default function () {}\n');
  }
  return root;
}

describe('resolveScenario', () => {
  it("prefers the pack's flow over a generic scenario of the same name", async () => {
    const root = await scenarioRoot();
    assert.equal(resolveScenario('demo', 'search', root), 'targets/demo/perf/k6/search.js');
    assert.equal(resolveScenario('demo', 'pages', root), 'perf/k6/scenarios/pages.js');
    assert.equal(resolveScenario('other', 'search', root), 'perf/k6/scenarios/search.js');
  });

  it('lists what exists when a scenario is unknown and refuses path tricks', async () => {
    const root = await scenarioRoot();
    assert.deepEqual(listScenarios('demo', root), ['login', 'pages', 'search']);
    assert.throws(
      () => resolveScenario('demo', 'checkout', root),
      /No k6 scenario "checkout"\. Available: login, pages, search/,
    );
    assert.throws(() => resolveScenario('demo', '../secrets', root), /Invalid scenario name/);
  });
});

describe('k6 environment', () => {
  const pages = [
    { name: 'home', path: '/#/search', suites: ['perf' as const] },
    { name: 'login', path: '/#/login', suites: ['a11y' as const, 'perf' as const] },
    { name: 'product', path: '/product/1', suites: ['perf' as const] },
    { name: 'contact', path: '/#/contact' },
  ];

  it('sends the document path of each perf page once', () => {
    assert.deepEqual(perfPagePaths(pages), ['/', '/product/1']);
  });

  it('passes target, safety list, profile and search settings', () => {
    const env = k6Env({
      config: { heavyToolHosts: ['localhost', 'sut'], runId: 'run-1' },
      pack: { pages, perf: { search: { path: '/rest/products/search', queryParam: 'q', terms: ['apple', 'juice'] } } },
      baseURL: 'http://sut:3000',
      profile: 'load',
    });
    assert.deepEqual(env, {
      SG_BASE_URL: 'http://sut:3000',
      SG_HEAVY_TOOL_HOSTS: 'localhost,sut',
      SG_K6_PROFILE: 'load',
      SG_RUN_ID: 'run-1',
      SG_PAGE_PATHS: '/,/product/1',
      SG_SEARCH_PATH: '/rest/products/search',
      SG_SEARCH_PARAM: 'q',
      SG_SEARCH_TERMS: 'apple,juice',
    });
  });

  it('omits search settings for packs without a search endpoint', () => {
    const env = k6Env({
      config: { heavyToolHosts: ['localhost'], runId: 'r' },
      pack: { pages },
      baseURL: 'http://localhost:3000',
      profile: 'smoke',
    });
    assert.equal('SG_SEARCH_PATH' in env, false);
  });
});

describe('k6Command', () => {
  const input = {
    script: 'perf/k6/scenarios/search.js',
    summary: 'reports/k6/search-load.json',
    env: { SG_BASE_URL: 'http://sut:3000', SG_K6_PROFILE: 'load' },
  };

  it('runs the local k6 binary from the repository root', () => {
    assert.deepEqual(k6Command({ ...input, docker: false }), {
      command: 'k6',
      args: ['run', '--summary-export', 'reports/k6/search-load.json', 'perf/k6/scenarios/search.js'],
    });
  });

  it('runs the pinned image on sg-net with the repository mounted and env passed by name', () => {
    const { command, args } = k6Command({ ...input, docker: true });
    assert.equal(command, 'docker');
    assert.deepEqual(args.slice(0, 4), ['run', '--rm', '--network', 'sg-net']);
    assert.ok(args.includes(`${REPO_ROOT}:/work`));
    assert.deepEqual(args.slice(args.indexOf('-e'), args.indexOf('-e') + 4), [
      '-e',
      'SG_BASE_URL',
      '-e',
      'SG_K6_PROFILE',
    ]);
    assert.ok(args.some((arg) => arg.startsWith('grafana/k6:')));
    assert.deepEqual(args.slice(-4), [
      'run',
      '--summary-export',
      'reports/k6/search-load.json',
      'perf/k6/scenarios/search.js',
    ]);
  });
});
