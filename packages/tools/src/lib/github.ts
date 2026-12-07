import { appendFile } from 'node:fs/promises';

/** Adds markdown to the GitHub Actions job summary; a no-op outside Actions. */
export async function appendStepSummary(markdown: string, env: NodeJS.ProcessEnv = process.env): Promise<void> {
  if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `${markdown.trimEnd()}\n\n`, 'utf8');
}

/** Link to the current Actions run, when running in GitHub Actions. */
export function actionsRunUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = env;
  if (!GITHUB_SERVER_URL || !GITHUB_REPOSITORY || !GITHUB_RUN_ID) return undefined;
  return `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
}

/** A GitHub Actions warning annotation, or a plain warning line elsewhere. */
export function warn(message: string, env: NodeJS.ProcessEnv = process.env): void {
  console.warn(env.GITHUB_ACTIONS === 'true' ? `::warning::${message}` : `⚠ ${message}`);
}
