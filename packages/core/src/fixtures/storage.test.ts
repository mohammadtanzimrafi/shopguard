import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EMPTY_STORAGE_STATE, cookieFor, mergeStorageStates } from './storage';

const BASE = 'http://localhost:3000';

describe('storage states', () => {
  it('builds a host-only session cookie for the base URL', () => {
    assert.deepEqual(cookieFor(`${BASE}/#/`, 'language', 'en'), {
      name: 'language',
      value: 'en',
      domain: 'localhost',
      path: '/',
      expires: -1,
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    });
  });

  it('merges cookies and localStorage with later states winning', () => {
    const guest = {
      cookies: [cookieFor(BASE, 'language', 'en')],
      origins: [{ origin: BASE, localStorage: [{ name: 'a', value: '1' }] }],
    };
    const signedIn = {
      cookies: [cookieFor(BASE, 'language', 'de'), cookieFor(BASE, 'token', 't')],
      origins: [{ origin: BASE, localStorage: [{ name: 'token', value: 't' }] }],
    };
    const merged = mergeStorageStates(guest, undefined, signedIn);
    assert.deepEqual(
      merged.cookies.map((c) => `${c.name}=${c.value}`),
      ['language=de', 'token=t'],
    );
    assert.deepEqual(merged.origins, [
      {
        origin: BASE,
        localStorage: [
          { name: 'a', value: '1' },
          { name: 'token', value: 't' },
        ],
      },
    ]);
  });

  it('merges nothing into an empty state', () => {
    assert.deepEqual(mergeStorageStates(), EMPTY_STORAGE_STATE);
  });
});
