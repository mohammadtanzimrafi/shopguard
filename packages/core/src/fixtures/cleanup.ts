import { errorMessage } from '../util/files';

export type CleanupTask = () => Promise<unknown>;

/**
 * Collects undo actions for records a test creates. Tasks run in reverse order after the test,
 * and a failing task never hides the others or the test result.
 */
export class CleanupRegistry {
  private readonly tasks: Array<{ label: string; run: CleanupTask }> = [];

  add(label: string, run: CleanupTask): void {
    this.tasks.push({ label, run });
  }

  get size(): number {
    return this.tasks.length;
  }

  /** Runs and clears every task; returns one message per failure. */
  async run(): Promise<string[]> {
    const failures: string[] = [];
    for (const task of this.tasks.splice(0).reverse()) {
      try {
        await task.run();
      } catch (error) {
        failures.push(`${task.label}: ${errorMessage(error)}`);
      }
    }
    return failures;
  }
}
