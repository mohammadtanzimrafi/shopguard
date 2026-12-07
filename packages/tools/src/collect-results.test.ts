import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import type { FunctionalReport, PageSpec, TestRecord } from '@shopguard/core';
import {
  a11ySection,
  collect,
  functionalSection,
  k6Section,
  lighthouseSection,
  pageKey,
  parseRulesTsv,
  runLinks,
  securitySection,
  visualSection,
} from './collect-results';

const record = (project: string, outcome: TestRecord['outcome'], title = `${project} ${outcome}`): TestRecord => ({
  id: title,
  title,
  // The a11y project's records here are generic axe scans; a pack's own a11y journeys are tested separately.
  file: project === 'a11y' ? 'suites/generic/a11y/a11y.spec.ts' : 'suites/generic/a.spec.ts',
  project,
  outcome,
  expectedStatus: 'passed',
  status: outcome === 'unexpected' ? 'failed' : outcome === 'skipped' ? 'skipped' : 'passed',
  durationMs: 1000,
  retries: outcome === 'flaky' ? 1 : 0,
  tags: [],
  stories: [],
  qase: [],
  issues: [],
});

const report: FunctionalReport = {
  generatedAt: '2026-12-07T21:00:00.000Z',
  status: 'failed',
  durationMs: 120_000,
  tests: [
    record('api', 'expected'),
    record('chromium', 'unexpected'),
    record('chromium', 'flaky'),
    record('a11y', 'unexpected'),
    record('quarantine', 'unexpected'),
    record('visual-chromium', 'expected'),
    record('visual-pixel-7', 'unexpected'),
    record('visual-pixel-7', 'skipped', 'skipped snapshot'),
  ],
};

const PAGES: PageSpec[] = [
  { name: 'home', path: '/#/search' },
  { name: 'login', path: '/#/login' },
];

describe('functional and visual sections', () => {
  it('leave accessibility, visual and quarantined tests out of the functional gate', () => {
    const functional = functionalSection(report);
    assert.equal(functional?.total, 3);
    assert.equal(functional?.failed, 1);
    assert.equal(functional?.flaky, 1);
  });

  it('count executed visual snapshots and the ones that differed', () => {
    assert.deepEqual(visualSection(report), { snapshots: 2, diffs: 1 });
  });

  it("count a pack's own a11y journeys as functional tests", () => {
    const journey = { ...record('a11y', 'unexpected'), file: 'targets/juice-shop/tests/a11y/keyboard.spec.ts' };
    assert.deepEqual(functionalSection({ ...report, tests: [journey] })?.failed, 1);
  });

  it('are absent when no such tests ran', () => {
    const onlyA11y = { ...report, tests: [record('a11y', 'expected')] };
    assert.equal(functionalSection(onlyA11y), undefined);
    assert.equal(visualSection(onlyA11y), undefined);
  });
});

describe('a11ySection', () => {
  it('sums new rule violations and baseline counts over pages', () => {
    const page = (name: string, newViolations: string[], baselineViolations: number) => ({
      target: 'juice-shop',
      page: name,
      url: `http://localhost:3000/#/${name}`,
      violations: [],
      newViolations,
      baselineViolations,
    });
    assert.deepEqual(a11ySection([page('home', ['color-contrast'], 3), page('login', [], 2)]), {
      pages: 2,
      newViolations: 1,
      baselineViolations: 5,
    });
    assert.equal(a11ySection([]), undefined);
  });
});

describe('performance sections', () => {
  it('read p95 and error rate from a k6 summary export', () => {
    const summary = { metrics: { http_req_duration: { 'p(95)': 512.37 }, http_req_failed: { value: 0.002 } } };
    assert.deepEqual(k6Section(summary), { searchP95Ms: 512, errorRate: 0.002 });
  });

  it('key Lighthouse results by page name when the URL matches a page', () => {
    assert.equal(pageKey('http://sut:3000/#/login', PAGES), 'login');
    assert.equal(pageKey('http://localhost:3000/#/about', PAGES), 'http://localhost:3000/#/about');
    const lhr = (lcp: number, cls: number) => ({
      audits: {
        'largest-contentful-paint': { numericValue: lcp },
        'cumulative-layout-shift': { numericValue: cls },
      },
    });
    assert.deepEqual(lighthouseSection([{ url: 'http://localhost:3000/#/search', lhr: lhr(1899.6, 0.01234) }], PAGES), {
      lcpMs: { home: 1900 },
      clsScore: { home: 0.012 },
    });
  });
});

describe('security section', () => {
  const zap = (...alerts: Array<[pluginid: string, riskcode: string]>) => ({
    site: [{ alerts: alerts.map(([pluginid, riskcode]) => ({ pluginid, riskcode })) }],
  });

  it('counts alerts by risk and flags high or medium plugins without a triage decision', () => {
    const triaged = parseRulesTsv('# id\taction\tname\n10038\tWARN\tCSP not set\r\n10020\tIGNORE\tX-Frame-Options\n');
    assert.deepEqual([...triaged], ['10038', '10020']);
    assert.deepEqual(
      securitySection([zap(['10038', '2'], ['40012', '3']), zap(['10020', '1'], ['90022', '2'])], triaged),
      {
        zapHigh: 1,
        zapMedium: 2,
        zapLow: 1,
        untriaged: 2,
      },
    );
  });

  it('accepts a single site object and is absent without reports', () => {
    assert.equal(securitySection([{ site: { alerts: [{ pluginid: '1', riskcode: '3' }] } }], new Set())?.zapHigh, 1);
    assert.equal(securitySection([], new Set()), undefined);
  });
});

describe('runLinks', () => {
  it('links the Actions run and the published reports when known', () => {
    const env = {
      GITHUB_SERVER_URL: 'https://github.com',
      GITHUB_REPOSITORY: 'acme/shopguard',
      GITHUB_RUN_ID: '99',
      SG_PAGES_URL: 'https://acme.github.io/shopguard/',
    };
    assert.deepEqual(runLinks('juice-shop', env), {
      run: 'https://github.com/acme/shopguard/actions/runs/99',
      allure: 'https://acme.github.io/shopguard/allure/juice-shop/',
      dashboard: 'https://acme.github.io/shopguard/',
    });
    assert.deepEqual(runLinks('juice-shop', {}), { run: undefined, allure: undefined, dashboard: undefined });
  });
});

describe('collect', () => {
  const config = {
    target: 'juice-shop',
    runId: '20261207-210000-nightly-412',
    profile: 'nightly' as const,
    sut: {
      image: 'bkimminich/juice-shop',
      tag: 'v20.2.0',
      version: '20.2.0',
      digest: `sha256:${'a'.repeat(64)}`,
      healthPath: '/rest/admin/application-version',
    },
  };

  async function reportsDir(): Promise<string> {
    const dir = await mkdtemp(path.join(tmpdir(), 'sg-collect-'));
    const write = async (file: string, data: unknown) => {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await writeFile(path.join(dir, file), typeof data === 'string' ? data : JSON.stringify(data));
    };
    await write('functional.json', report);
    await write('a11y/juice-shop-home.json', {
      target: 'juice-shop',
      page: 'home',
      url: 'http://localhost:3000/#/search',
      newViolations: [],
      baselineViolations: 4,
      violations: [],
    });
    await write('a11y/prestashop-home.json', {
      target: 'prestashop',
      page: 'home',
      url: 'http://localhost:8080/',
      newViolations: ['x'],
      baselineViolations: 0,
      violations: [],
    });
    await write('k6/search-load.json', {
      metrics: { http_req_duration: { 'p(95)': 700 }, http_req_failed: { value: 0 } },
    });
    await write('k6/search-smoke.json', { metrics: { http_req_duration: { 'p(95)': 300 } } });
    // Written last, but stress runs exist to cross the limit: the gate reads the load profile.
    await write('k6/search-stress.json', { metrics: { http_req_duration: { 'p(95)': 9000 } } });
    // LHCI stores absolute paths of the machine that ran it; the collector falls back to the file name.
    await write('lighthouse/manifest.json', [
      { url: 'http://localhost:3000/#/login', isRepresentativeRun: true, jsonPath: '/runner/work/lhr-1.json' },
      { url: 'http://localhost:3000/#/login', isRepresentativeRun: false, jsonPath: '/runner/work/lhr-2.json' },
    ]);
    await write('lighthouse/lhr-1.json', { audits: { 'largest-contentful-paint': { numericValue: 2100 } } });
    await write('zap/zap-baseline.json', { site: [{ alerts: [{ pluginid: '10038', riskcode: '2' }] }] });
    await write('rules.tsv', '10038\tWARN\tCSP\n');
    return dir;
  }

  it('builds a valid run summary from every source it finds', async () => {
    const dir = await reportsDir();
    const summary = collect({
      dir,
      config,
      pages: PAGES,
      rulesFile: path.join(dir, 'rules.tsv'),
      env: { GITHUB_SHA: 'a1b2c3d', GITHUB_REF_NAME: 'main' },
      now: new Date('2026-12-07T21:40:00.000Z'),
    });
    assert.equal(summary.runId, config.runId);
    assert.equal(summary.targetVersion, '20.2.0');
    assert.equal(summary.commit, 'a1b2c3d');
    assert.equal(summary.branch, 'main');
    assert.equal(summary.createdAt, '2026-12-07T21:40:00.000Z');
    assert.equal(summary.functional?.failed, 1);
    assert.deepEqual(summary.visual, { snapshots: 2, diffs: 1 });
    assert.deepEqual(summary.a11y, { pages: 1, newViolations: 0, baselineViolations: 4 });
    assert.deepEqual(summary.performance, { searchP95Ms: 700, errorRate: 0, lcpMs: { login: 2100 }, clsScore: {} });
    assert.deepEqual(summary.security, { zapHigh: 0, zapMedium: 1, zapLow: 0, untriaged: 0 });
  });

  it('leaves out what was not measured', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'sg-collect-empty-'));
    const summary = collect({
      dir,
      config,
      pages: PAGES,
      rulesFile: path.join(dir, 'none.tsv'),
      env: { GITHUB_SHA: 'x' },
    });
    for (const section of ['functional', 'visual', 'a11y', 'performance', 'security'] as const) {
      assert.equal(summary[section], undefined, section);
    }
  });

  it('stops on a malformed result file instead of hiding it', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'sg-collect-bad-'));
    await writeFile(path.join(dir, 'functional.json'), '{ not json');
    assert.throws(
      () => collect({ dir, config, pages: PAGES, rulesFile: '', env: { GITHUB_SHA: 'x' } }),
      /functional\.json is not valid JSON/,
    );
  });
});
