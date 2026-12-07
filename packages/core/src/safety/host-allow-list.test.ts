import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { UnsafeHostError, assertAllowedHost } from './host-allow-list';

const ALLOWED = ['localhost', '127.0.0.1', 'sut', '[::1]'];

describe('assertAllowedHost', () => {
  it('accepts allow-listed hosts on any port and returns the parsed URL', () => {
    assert.equal(assertAllowedHost('http://localhost:3000/#/search', ALLOWED).port, '3000');
    assert.equal(assertAllowedHost('http://sut:3000', ALLOWED).hostname, 'sut');
    assert.equal(assertAllowedHost('https://127.0.0.1', ALLOWED).hostname, '127.0.0.1');
    assert.equal(assertAllowedHost('http://[::1]:8080', ALLOWED).hostname, '[::1]');
  });

  it('matches hosts exactly and case-insensitively', () => {
    assert.equal(assertAllowedHost('http://LOCALHOST:3000', ALLOWED).hostname, 'localhost');
    assert.throws(() => assertAllowedHost('http://localhost.example.com', ALLOWED), UnsafeHostError);
    assert.throws(() => assertAllowedHost('http://sut.attacker.test', ALLOWED), UnsafeHostError);
  });

  it('refuses other hosts, schemes and malformed URLs', () => {
    assert.throws(() => assertAllowedHost('https://example.com', ALLOWED), UnsafeHostError);
    assert.throws(() => assertAllowedHost('file:///etc/passwd', ALLOWED), /Only http and https/);
    assert.throws(() => assertAllowedHost('not a url', ALLOWED), /not a valid URL/);
  });
});
