import { test, type TestDetails } from '@playwright/test';
import type { KnownDefect } from '../target/contract';
import { toArray } from '../util/objects';

export const TAGS = [
  '@smoke',
  '@regression',
  '@api',
  '@e2e',
  '@component',
  '@generic',
  '@a11y',
  '@visual',
  '@i18n',
  '@security',
  '@resilience',
  '@quarantine',
] as const;
export type Tag = (typeof TAGS)[number];
export type StoryId = `US-${string}`;

export interface TestMeta {
  /** Story (or stories) from docs/requirements.md this test proves. Required: it feeds the RTM. */
  story: StoryId | readonly StoryId[];
  /** Qase case id(s); the Qase reporter reads the QaseID annotation. */
  qase?: number | readonly number[];
  tags?: readonly Tag[];
}

/**
 * Test details carrying tags and traceability annotations:
 *   test('guest cannot open admin', meta({ story: 'US-23', qase: 42, tags: ['@smoke'] }), async () => {...})
 */
export function meta({ story, qase, tags = [] }: TestMeta): TestDetails {
  return {
    tag: [...tags],
    annotation: [
      ...toArray(story).map((description) => ({ type: 'story', description })),
      ...toArray(qase).map((id) => ({ type: 'QaseID', description: String(id) })),
    ],
  };
}

/**
 * Marks the running test as an expected failure caused by a known defect. The test still asserts
 * the correct behaviour, so it turns red the day the defect is fixed and the marker can go.
 * Pass `applies` when the defect shows only in some runs, e.g. `knownDefect(DEFECTS.x, isMobile)`.
 */
export function knownDefect(defect: KnownDefect, applies = true): void {
  if (!applies) return;
  test.info().annotations.push({ type: 'issue', description: `${defect.id} ${defect.link}` });
  test.fail(true, `Known defect ${defect.id} (${defect.severity}): ${defect.title}`);
}
