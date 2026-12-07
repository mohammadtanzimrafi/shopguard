import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  FunctionalReportSchema,
  SUMMARY_REPORTER,
  escapeTableCell,
  fromRoot,
  listTargets,
  readJsonSync,
  writeJson,
  type TestRecord,
} from '@shopguard/core';
import { UsageError, displayPath, runMain } from './lib/cli';
import { toolEnv } from './lib/config';
import { capture, playwrightCli } from './lib/process';
import { layerOf, type Layer } from './lib/projects';

/** Stories at or above this risk need at least one API and one UI test (goal GL1). */
export const HIGH_RISK = 15;

/**
 * Generates the requirements traceability matrix from docs/requirements.md and the story annotations
 * of every test (`playwright test --list`, so nothing runs). `--check` fails when a high-risk story
 * lacks an API or a UI test.
 */
async function main(argv: string[]): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    options: {
      check: { type: 'boolean', default: false },
      target: { type: 'string', multiple: true },
      requirements: { type: 'string', default: 'docs/requirements.md' },
      out: { type: 'string', default: 'docs/rtm.md' },
      json: { type: 'string', default: 'reports/rtm.json' },
    },
  });
  const requirementsFile = fromRoot(values.requirements);
  if (!existsSync(requirementsFile)) throw new UsageError(`${requirementsFile} not found`);
  const stories = parseRequirements(readFileSync(requirementsFile, 'utf8'));

  const targets = values.target ?? listTargets();
  const listings = [];
  for (const target of targets) listings.push({ target, tests: await listTests(target) });
  const rtm = buildRtm(stories, listings);

  await mkdir(path.dirname(fromRoot(values.out)), { recursive: true });
  await writeFile(fromRoot(values.out), rtmMarkdown(rtm), 'utf8');
  await writeJson(fromRoot(values.json), { generatedAt: new Date().toISOString(), ...rtm });

  const { totals } = rtm;
  console.log(
    `RTM: ${totals.traced}/${totals.stories} stories traced, ${totals.highRiskCovered}/${totals.highRisk} high-risk ` +
      `stories at API and UI → ${displayPath(fromRoot(values.out))}`,
  );
  for (const id of rtm.unknownStories) console.warn(`⚠ ${id} is used by tests but missing from docs/requirements.md`);

  const gaps = rtm.stories.filter((s) => s.risk >= HIGH_RISK && s.status === 'gap');
  if (values.check && gaps.length > 0) {
    for (const s of gaps) console.error(`✗ ${s.id} (risk ${s.risk}) needs API and UI tests: api ${s.api}, ui ${s.ui}`);
    return 1;
  }
  return 0;
}

// ---- Requirements -----------------------------------------------------------------------------------

export interface Story {
  id: string;
  story: string;
  area: string;
  likelihood: number;
  impact: number;
  risk: number;
}

const STORY_ROW = /^\s*\|\s*US-\d+\s*\|/;

/** Reads the story table rows: | US-01 | story | area | L | I | risk |. */
export function parseRequirements(markdown: string): Story[] {
  const stories: Story[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    if (!STORY_ROW.test(line)) continue;
    const cells = line
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((cell) => cell.trim());
    const [id = '', story = '', area = '', ...scores] = cells;
    const [likelihood, impact, risk] = scores.slice(0, 3).map(Number);
    if (
      likelihood === undefined ||
      impact === undefined ||
      risk === undefined ||
      [likelihood, impact, risk].some((n) => !Number.isInteger(n))
    ) {
      throw new UsageError(`Malformed story row in requirements: ${line.trim()}`);
    }
    if (stories.some((s) => s.id === id)) throw new UsageError(`Story ${id} appears twice in requirements`);
    stories.push({ id, story, area, likelihood, impact, risk });
  }
  if (stories.length === 0)
    throw new UsageError('No story rows (| US-01 | story | area | L | I | risk |) in requirements');
  return stories;
}

// ---- Matrix -----------------------------------------------------------------------------------------

export interface TracedTest {
  target: string;
  layer: Layer;
  title: string;
  file: string;
}

export interface StoryRow extends Story {
  api: number;
  ui: number;
  other: number;
  targets: string[];
  status: 'covered' | 'gap';
  tests: TracedTest[];
}

export interface Rtm {
  stories: StoryRow[];
  /** Tests without any story annotation. */
  untraced: TracedTest[];
  /** Story ids used by tests that requirements.md does not define. */
  unknownStories: string[];
  totals: { stories: number; traced: number; highRisk: number; highRiskCovered: number; tests: number };
}

export interface Listing {
  target: string;
  tests: readonly Pick<TestRecord, 'title' | 'file' | 'project' | 'stories'>[];
}

/**
 * Joins stories with tests. A test listed once per device project counts once per layer;
 * a high-risk story is covered only with both an API and a UI test, any other story with any test.
 */
export function buildRtm(stories: readonly Story[], listings: readonly Listing[]): Rtm {
  const byStory = new Map<string, Map<string, TracedTest>>();
  const untraced = new Map<string, TracedTest>();
  for (const { target, tests } of listings) {
    for (const test of tests) {
      const layer = layerOf(test.project);
      if (!layer) continue;
      const traced: TracedTest = { target, layer, title: test.title, file: test.file };
      const key = `${target}|${layer}|${test.file}|${test.title}`;
      if (test.stories.length === 0) untraced.set(key, traced);
      for (const id of test.stories) {
        const tests = byStory.get(id) ?? new Map<string, TracedTest>();
        byStory.set(id, tests.set(key, traced));
      }
    }
  }

  const rows = stories.map((story): StoryRow => {
    const tests = [...(byStory.get(story.id)?.values() ?? [])].sort(byLayerAndTitle);
    const count = (layer: Layer) => tests.filter((t) => t.layer === layer).length;
    const [api, ui, other] = [count('api'), count('ui'), count('other')];
    const covered = story.risk >= HIGH_RISK ? api > 0 && ui > 0 : tests.length > 0;
    const targets = [...new Set(tests.map((t) => t.target))].sort();
    return { ...story, api, ui, other, targets, status: covered ? 'covered' : 'gap', tests };
  });

  const known = new Set(stories.map((s) => s.id));
  const highRisk = rows.filter((s) => s.risk >= HIGH_RISK);
  const distinctTests = new Set(
    listings.flatMap(({ target, tests }) => tests.map((t) => `${target}|${t.file}|${t.title}`)),
  );
  return {
    stories: rows,
    untraced: [...untraced.values()].sort(byLayerAndTitle),
    unknownStories: [...byStory.keys()].filter((id) => !known.has(id)).sort(),
    totals: {
      stories: rows.length,
      traced: rows.filter((s) => s.tests.length > 0).length,
      highRisk: highRisk.length,
      highRiskCovered: highRisk.filter((s) => s.status === 'covered').length,
      tests: distinctTests.size,
    },
  };
}

const LAYER_ORDER: Record<Layer, number> = { api: 0, ui: 1, other: 2 };
const byLayerAndTitle = (a: TracedTest, b: TracedTest) =>
  LAYER_ORDER[a.layer] - LAYER_ORDER[b.layer] || a.target.localeCompare(b.target) || a.title.localeCompare(b.title);

// ---- Markdown ---------------------------------------------------------------------------------------

const LAYER_LABEL: Record<Layer, string> = { api: 'API', ui: 'UI', other: 'Other' };

/** Deterministic output (no timestamps), so the committed file only changes when coverage changes. */
export function rtmMarkdown({ stories, untraced, unknownStories, totals }: Rtm): string {
  const percent = (part: number, whole: number) => (whole === 0 ? '–' : `${Math.round((part / whole) * 100)}%`);
  const targets = [...new Set(stories.flatMap((s) => s.targets))].sort();
  const lines = [
    '# Requirements traceability matrix',
    '',
    '<!-- Generated by `npm run rtm` from docs/requirements.md and test annotations. Do not edit by hand. -->',
    '',
    'Each test names the stories it proves with `meta({ story })`. Risk = likelihood × impact; stories with a',
    `risk of ${HIGH_RISK} or more need at least one API test and one UI test. "Other" counts accessibility, visual and link checks.`,
    '',
    '| Measure | Value |',
    '| --- | --- |',
    `| Stories traced to at least one test | ${totals.traced} / ${totals.stories} (${percent(totals.traced, totals.stories)}) |`,
    `| Risk ≥ ${HIGH_RISK} stories covered at API and UI | ${totals.highRiskCovered} / ${totals.highRisk} (${percent(totals.highRiskCovered, totals.highRisk)}) |`,
    `| Distinct tests | ${totals.tests} (${untraced.length} without a story ID) |`,
    `| Targets | ${targets.join(', ') || '–'} |`,
    '',
    '## Matrix',
    '',
    '| Story | Title | Area | Risk | API | UI | Other | Targets | Status |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |',
    ...stories.map(
      (s) =>
        `| ${s.id} | ${escapeTableCell(s.story)} | ${s.area} | ${s.risk} | ${s.api} | ${s.ui} | ${s.other} | ` +
        `${s.targets.join(', ') || '–'} | ${s.status === 'covered' ? '✅ covered' : '❌ gap'} |`,
    ),
    '',
    '## Tests per story',
    '',
    ...stories.filter((s) => s.tests.length > 0).flatMap((s) => details(`${s.id} ${s.story}`, s.tests)),
  ];
  if (unknownStories.length > 0) {
    lines.push('## Unknown story IDs', '', 'Used by tests but missing from docs/requirements.md:', '');
    lines.push(...unknownStories.map((id) => `- ${id}`), '');
  }
  if (untraced.length > 0) lines.push('## Tests without a story ID', '', ...details('Untraced tests', untraced));
  return `${lines.join('\n').trimEnd()}\n`;
}

function details(summary: string, tests: readonly TracedTest[]): string[] {
  return [
    '<details>',
    `<summary>${escapeHtml(summary)} (${tests.length} ${tests.length === 1 ? 'test' : 'tests'})</summary>`,
    '',
    '| Layer | Target | Test | File |',
    '| --- | --- | --- | --- |',
    ...tests.map((t) => `| ${LAYER_LABEL[t.layer]} | ${t.target} | ${escapeTableCell(t.title)} | \`${t.file}\` |`),
    '',
    '</details>',
    '',
  ];
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---- Listing ----------------------------------------------------------------------------------------

/** Lists a target's tests with the summary reporter; nothing runs and no app is needed. */
async function listTests(target: string): Promise<TestRecord[]> {
  const file = fromRoot('reports', 'rtm', `${target}-tests.json`);
  await rm(file, { force: true });
  const env = { ...toolEnv(), SG_TARGET: target, SG_SUMMARY_FILE: file };
  const { code, output } = await capture(playwrightCli(['test', '--list', `--reporter=${SUMMARY_REPORTER}`]), { env });
  const parsed = FunctionalReportSchema.safeParse(readJsonSync(file));
  if (code !== 0 || !parsed.success) throw new UsageError(`Listing the tests of ${target} failed:\n${output.trim()}`);
  return parsed.data.tests;
}

if (require.main === module) runMain(main);
