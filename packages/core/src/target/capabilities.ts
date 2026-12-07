import { test } from '@playwright/test';
import { loadConfig } from '../config/loader';
import type { Capabilities, KnownDefect, PageSpec, PageSuite, TargetPack } from './contract';
import { loadTarget } from './registry';

export type Capability = Exclude<keyof Capabilities, 'languages'>;

/** The pack selected for this run (SG_TARGET). Generic suites use it to generate one test per page. */
export function currentTarget(): TargetPack {
  return loadTarget(loadConfig().target);
}

export function hasCapability(target: TargetPack, capability: Capability): boolean {
  return target.capabilities[capability];
}

/**
 * Skips the current test or describe block when the pack lacks a capability.
 * The report then shows what was not run, with the reason, instead of hiding it.
 */
export function requireCapability(target: TargetPack, capability: Capability): void {
  test.skip(!hasCapability(target, capability), `${target.id} does not declare the "${capability}" capability`);
}

/** Pages taking part in a generic suite. Every page takes part in smoke. */
export function pagesFor(target: TargetPack, suite: PageSuite): PageSpec[] {
  return target.pages.filter((page) => suite === 'smoke' || page.suites?.includes(suite));
}

export function findKnownDefect(target: TargetPack, key: string): KnownDefect | undefined {
  return target.knownDefects?.find((defect) => defect.matches?.includes(key));
}
