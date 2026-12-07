import type { StorageState } from '../target/contract';

export const EMPTY_STORAGE_STATE: StorageState = { cookies: [], origins: [] };

type Cookie = StorageState['cookies'][number];
type Origin = StorageState['origins'][number];

/** Merges storage states; later states win per cookie (name, domain, path) and per localStorage key. */
export function mergeStorageStates(...states: ReadonlyArray<StorageState | undefined>): StorageState {
  const cookies = new Map<string, Cookie>();
  const origins = new Map<string, Map<string, string>>();
  for (const state of states) {
    if (!state) continue;
    for (const cookie of state.cookies) cookies.set(`${cookie.name}|${cookie.domain}|${cookie.path}`, cookie);
    for (const origin of state.origins) {
      const entries = origins.get(origin.origin) ?? new Map<string, string>();
      for (const { name, value } of origin.localStorage) entries.set(name, value);
      origins.set(origin.origin, entries);
    }
  }
  return {
    cookies: [...cookies.values()],
    origins: [...origins].map(([origin, entries]): Origin => ({
      origin,
      localStorage: [...entries].map(([name, value]) => ({ name, value })),
    })),
  };
}

/** A session cookie for the target host, for packs that preset UI state (consent, language). */
export function cookieFor(baseURL: string, name: string, value: string): Cookie {
  const { hostname } = new URL(baseURL);
  return {
    name,
    value,
    domain: hostname,
    path: '/',
    expires: -1,
    httpOnly: false,
    secure: false,
    sameSite: 'Lax',
  };
}
