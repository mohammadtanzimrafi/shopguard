import type { Project } from '@playwright/test';
import { DEVICE_PROFILES, type DeviceName } from '../config/devices';

const QUARANTINE = /@quarantine/;

/** Projects that are not device projects. Tools classify results by these names. */
export const PROJECTS = {
  api: 'api',
  links: 'links',
  a11y: 'a11y',
  resilience: 'resilience',
  quarantine: 'quarantine',
} as const;

/** Visual projects are named visual-<device>. */
export const VISUAL_PROJECT_PREFIX = 'visual-';

/** The generic axe scans: their results are counted in the run summary's own a11y section. */
export const GENERIC_A11Y_DIR = 'suites/generic/a11y/';

/**
 * Playwright projects for one target. Device projects come from the device list; API and
 * non-functional projects run once, on the engine each needs. @quarantine tests run only in
 * the quarantine project, which sits outside every gate.
 */
export function buildProjects(targetId: string, devices: readonly DeviceName[]): Project[] {
  const pack = `targets/${targetId}/tests`;
  const desktop = DEVICE_PROFILES.chromium.use;
  const suites = {
    api: [`${pack}/api/**/*.spec.ts`, 'suites/generic/headers/**/*.spec.ts'],
    browser: [`${pack}/e2e/**/*.spec.ts`, `${pack}/component/**/*.spec.ts`, 'suites/generic/smoke/**/*.spec.ts'],
    links: ['suites/generic/links/**/*.spec.ts'],
    a11y: [`${GENERIC_A11Y_DIR}**/*.spec.ts`, `${pack}/a11y/**/*.spec.ts`],
    visual: ['suites/generic/visual/**/*.spec.ts'],
    resilience: [`${pack}/resilience/**/*.spec.ts`],
  };

  return [
    { name: PROJECTS.api, testMatch: suites.api, grepInvert: QUARANTINE },
    ...devices.map((device) => ({
      name: device,
      use: { ...DEVICE_PROFILES[device].use },
      testMatch: suites.browser,
      grepInvert: QUARANTINE,
    })),
    { name: PROJECTS.links, use: { ...desktop }, testMatch: suites.links, grepInvert: QUARANTINE },
    { name: PROJECTS.a11y, use: { ...desktop }, testMatch: suites.a11y, grepInvert: QUARANTINE },
    {
      name: `${VISUAL_PROJECT_PREFIX}chromium`,
      use: { ...desktop },
      testMatch: suites.visual,
      grepInvert: QUARANTINE,
    },
    {
      name: `${VISUAL_PROJECT_PREFIX}pixel-7`,
      use: { ...DEVICE_PROFILES['pixel-7'].use },
      testMatch: suites.visual,
      grepInvert: QUARANTINE,
    },
    { name: PROJECTS.resilience, use: { ...desktop }, testMatch: suites.resilience, grepInvert: QUARANTINE },
    { name: PROJECTS.quarantine, use: { ...desktop }, testMatch: Object.values(suites).flat(), grep: QUARANTINE },
  ];
}
