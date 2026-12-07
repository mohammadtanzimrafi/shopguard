import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TEST_EMAIL_DOMAIN, accountEmail, strongPassword, uniqueSuffix } from './identity';

describe('test identities', () => {
  it('traces worker accounts back to run, worker and slot', () => {
    assert.equal(accountEmail('20261207-210005-ci-7', 3, 2), `sg+20261207-210005-ci-7-w3-2@${TEST_EMAIL_DOMAIN}`);
  });

  it('creates passwords that meet common complexity rules', () => {
    const password = strongPassword();
    assert.ok(password.length >= 12);
    for (const rule of [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/]) assert.match(password, rule);
    assert.notEqual(strongPassword(), password);
  });

  it('makes hex suffixes of the requested size', () => {
    assert.match(uniqueSuffix(3), /^[a-f0-9]{6}$/);
  });
});
