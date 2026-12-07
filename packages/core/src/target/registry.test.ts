import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TARGET_CONTRACT_VERSION } from './contract';
import { TargetError, assertTargetPack, listTargets, loadTarget } from './registry';

const validPack = () => ({
  id: 'demo-shop',
  name: 'Demo Shop',
  contractVersion: TARGET_CONTRACT_VERSION,
  baseURL: 'http://localhost:8080',
  sut: {
    image: 'demo/shop',
    tag: '1.0.0',
    version: '1.0.0',
    digest: `sha256:${'a'.repeat(64)}`,
    healthPath: '/health',
  },
  roles: { guest: { description: 'g' }, customer: { description: 'c' }, admin: { description: 'a' } },
  auth: { createAccount: async () => ({}), signIn: async () => ({}) },
  pages: [{ name: 'home', path: '/' }],
  capabilities: { api: true, checkout: false, languages: ['en'], a11y: true, visual: true, perf: false, zap: false },
});

describe('assertTargetPack', () => {
  it('accepts a pack that meets the contract', () => {
    assert.equal(assertTargetPack(validPack(), 'demo-shop').id, 'demo-shop');
  });

  it('explains which parts break the contract', () => {
    const pack = { ...validPack(), sut: { ...validPack().sut, digest: 'latest' }, auth: { signIn: 'nope' } };
    assert.throws(
      () => assertTargetPack(pack, 'demo-shop'),
      (error: Error) => {
        assert.ok(error instanceof TargetError);
        assert.match(error.message, /sut\.digest/);
        assert.match(error.message, /auth\.createAccount/);
        return true;
      },
    );
  });

  it('refuses duplicate page names, a mismatched id and another contract major', () => {
    const dupes = {
      ...validPack(),
      pages: [
        { name: 'home', path: '/' },
        { name: 'home', path: '/x' },
      ],
    };
    assert.throws(() => assertTargetPack(dupes), /page names must be unique/);
    assert.throws(() => assertTargetPack(validPack(), 'other-shop'), /declares id "demo-shop"/);
    assert.throws(() => assertTargetPack({ ...validPack(), contractVersion: '2.0.0' }), /implements contract 2\.0\.0/);
  });
});

describe('registry', () => {
  it('finds the packs under targets/', () => {
    assert.ok(listTargets().includes('juice-shop'));
  });

  it('loads a pack by id once and names the alternatives for an unknown id', () => {
    assert.equal(loadTarget('juice-shop'), loadTarget('juice-shop'));
    assert.throws(() => loadTarget('no-such-shop'), /Unknown target "no-such-shop"\. Available targets: .*juice-shop/);
  });
});
