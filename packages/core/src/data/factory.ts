import { faker, type Faker } from '@faker-js/faker';

export type Factory<T extends object> = (overrides?: Partial<T>) => T;

/**
 * Defines a Faker-based builder. Each call returns a fresh object; overrides replace
 * generated fields, so a test states only what matters to it.
 */
export function defineFactory<T extends object>(build: (faker: Faker, sequence: number) => T): Factory<T> {
  let sequence = 0;
  return (overrides = {}) => ({ ...build(faker, ++sequence), ...overrides });
}

export { faker };
