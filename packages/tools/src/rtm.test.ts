import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildRtm, parseRequirements, rtmMarkdown, type Listing } from './rtm';

const REQUIREMENTS = `
# Requirements

| ID | Story | Area | L | I | Risk |
|----|-------|------|---|---|------|
| US-02 | Log in, see my account, log out | Account | 4 | 5 | 20 |
| US-06 | Search products | Catalogue | 3 | 4 | 12 |
| US-26 | A customer cannot read or change another customer's basket | Roles | 5 | 5 | 25 |
| US-31 | Switch the shop language | Localisation | 2 | 3 | 6 |
`;

const test = (project: string, title: string, stories: string[], file = 'targets/juice-shop/tests/x.spec.ts') => ({
  project,
  title,
  stories,
  file,
});

const listings: Listing[] = [
  {
    target: 'juice-shop',
    tests: [
      test('api', 'Auth API › a customer signs in', ['US-02']),
      // The same UI test is listed once per device project; it counts once.
      test('chromium', 'Account › log in and out', ['US-02']),
      test('firefox', 'Account › log in and out', ['US-02']),
      test('api', 'Basket API › another basket is private', ['US-26']),
      test('a11y', 'login page meets WCAG 2.2 AA', ['US-34']),
      test('quarantine', 'Search › unstable', ['US-06']),
      test('chromium', 'helper smoke | no story', []),
    ],
  },
  { target: 'prestashop', tests: [test('chromium', 'Search › finds a product', ['US-06'])] },
];

describe('parseRequirements', () => {
  it('reads every story row with its scores', () => {
    const stories = parseRequirements(REQUIREMENTS);
    assert.equal(stories.length, 4);
    assert.deepEqual(stories[2], {
      id: 'US-26',
      story: "A customer cannot read or change another customer's basket",
      area: 'Roles',
      likelihood: 5,
      impact: 5,
      risk: 25,
    });
  });

  it('refuses malformed rows, duplicates and a file without stories', () => {
    assert.throws(() => parseRequirements('| US-01 | Register | Account | three | 5 | 15 |'), /Malformed story row/);
    assert.throws(
      () => parseRequirements('| US-01 | a | b | 1 | 1 | 1 |\n| US-01 | a | b | 1 | 1 | 1 |'),
      /appears twice/,
    );
    assert.throws(() => parseRequirements('# nothing here'), /No story rows/);
  });
});

describe('buildRtm', () => {
  const rtm = buildRtm(parseRequirements(REQUIREMENTS), listings);
  const row = (id: string) => rtm.stories.find((s) => s.id === id);

  it('counts distinct tests per layer and target', () => {
    assert.deepEqual([row('US-02')?.api, row('US-02')?.ui, row('US-02')?.other], [1, 1, 0]);
    assert.deepEqual(row('US-06')?.targets, ['prestashop']);
  });

  it('needs API and UI tests for high-risk stories and any test for the rest', () => {
    assert.equal(row('US-02')?.status, 'covered');
    assert.equal(row('US-26')?.status, 'gap');
    assert.equal(row('US-06')?.status, 'covered');
    assert.equal(row('US-31')?.status, 'gap');
  });

  it('ignores quarantined tests and reports untraced tests and unknown story ids', () => {
    assert.ok(!row('US-06')?.tests.some((t) => t.title.includes('unstable')));
    assert.deepEqual(
      rtm.untraced.map((t) => t.title),
      ['helper smoke | no story'],
    );
    assert.deepEqual(rtm.unknownStories, ['US-34']);
  });

  it('summarises coverage', () => {
    assert.deepEqual(rtm.totals, { stories: 4, traced: 3, highRisk: 2, highRiskCovered: 1, tests: 7 });
  });
});

describe('rtmMarkdown', () => {
  const markdown = rtmMarkdown(buildRtm(parseRequirements(REQUIREMENTS), listings));

  it('renders the matrix with statuses and per-story test lists', () => {
    assert.match(
      markdown,
      /\| US-02 \| Log in, see my account, log out \| Account \| 20 \| 1 \| 1 \| 0 \| juice-shop \| ✅ covered \|/,
    );
    assert.match(markdown, /\| US-26 \| .* \| 25 \| 1 \| 0 \| 0 \| juice-shop \| ❌ gap \|/);
    assert.match(markdown, /<summary>US-02 Log in, see my account, log out \(2 tests\)<\/summary>/);
    assert.match(markdown, /\| Risk ≥ 15 stories covered at API and UI \| 1 \/ 2 \(50%\) \|/);
  });

  it('escapes table pipes, lists unknown ids and is deterministic', () => {
    assert.match(markdown, /helper smoke \\\| no story/);
    assert.match(markdown, /## Unknown story IDs[\s\S]*- US-34/);
    assert.equal(markdown, rtmMarkdown(buildRtm(parseRequirements(REQUIREMENTS), listings)));
  });
});
