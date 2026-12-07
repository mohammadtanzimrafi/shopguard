import { GENERIC_A11Y_DIR, PROJECTS, VISUAL_PROJECT_PREFIX, type TestRecord } from '@shopguard/core';

/** How a Playwright project (core runner/projects.ts) counts in summaries and the RTM. */
export type Layer = 'api' | 'ui' | 'other';

const OTHER_LAYER = new Set<string>([PROJECTS.links, PROJECTS.a11y]);

export const isVisualProject = (project: string) => project.startsWith(VISUAL_PROJECT_PREFIX);
export const isQuarantine = (test: Pick<TestRecord, 'project'>) => test.project === PROJECTS.quarantine;

/**
 * Whether a test counts in the functional section and its gate. Visual snapshots and the generic axe scans
 * have their own sections; a pack's own a11y journeys (keyboard checkout) are functional tests that run in
 * the a11y project. Quarantined tests sit outside every gate.
 */
export const isFunctional = (test: Pick<TestRecord, 'project' | 'file'>) =>
  !isQuarantine(test) && !isVisualProject(test.project) && !test.file.startsWith(GENERIC_A11Y_DIR);

/** api → API layer; links, a11y and visual → other; every browser project → UI. Quarantine counts nowhere. */
export function layerOf(project: string): Layer | undefined {
  if (project === PROJECTS.quarantine) return undefined;
  if (project === PROJECTS.api) return 'api';
  if (OTHER_LAYER.has(project) || isVisualProject(project)) return 'other';
  return 'ui';
}
