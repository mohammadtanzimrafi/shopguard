import { RunSummarySchema, type RunSummary } from '@shopguard/core';
import { requireValidated } from './json';

/** Reads and validates a run-summary.json written by the collector. */
export function readSummary(file: string): RunSummary {
  return requireValidated(file, RunSummarySchema, 'Run `npm run collect` first.');
}
