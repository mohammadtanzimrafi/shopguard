/** Small, dependency-free helpers for plain configuration objects. */

export type PlainObject = Record<string, unknown>;

export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export function isPlainObject(value: unknown): value is PlainObject {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

/**
 * Merges layers left to right. Later layers win; plain objects merge recursively,
 * arrays and other values replace, and `undefined` never overwrites a value.
 */
export function deepMerge<T extends PlainObject>(...layers: ReadonlyArray<PlainObject | undefined>): T {
  const out: PlainObject = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const [key, value] of Object.entries(layer)) {
      if (value === undefined) continue;
      const current = out[key];
      out[key] = isPlainObject(current) && isPlainObject(value) ? deepMerge(current, value) : value;
    }
  }
  return out as T;
}

/** Freezes an object graph so configuration cannot drift after start-up. */
export function deepFreeze<T>(value: T): Readonly<T> {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

/** Drops `undefined` entries and empty nested objects, so absent settings never mask lower layers. */
export function compact(value: PlainObject): PlainObject | undefined {
  const out: PlainObject = {};
  for (const [key, child] of Object.entries(value)) {
    const cleaned = isPlainObject(child) ? compact(child) : child;
    if (cleaned !== undefined) out[key] = cleaned;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function toArray<T>(value: T | readonly T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? [...(value as readonly T[])] : [value as T];
}
