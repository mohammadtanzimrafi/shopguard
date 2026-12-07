import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { REPO_ROOT } from '@shopguard/core';
import { apiDefinitionPath, cookieHeader, sessionCredentials, zapCommand, zapEnv } from './run-zap';

const pack = {
  id: 'juice-shop',
  security: { zapContext: 'juice-shop.yaml', apiDefinition: 'security/zap/openapi/juice-shop.yaml' },
};

describe('zapCommand', () => {
  it('runs the baseline Automation Framework plan with plans read-only and reports writable', () => {
    const { command, args } = zapCommand({ mode: 'baseline', pack, targetUrl: 'http://sut:3000' });
    assert.equal(command, 'docker');
    assert.ok(args.includes(`${path.join(REPO_ROOT, 'security', 'zap')}:/zap/wrk/sg:ro`));
    assert.ok(args.includes(`${path.join(REPO_ROOT, 'reports', 'zap')}:/zap/wrk/out`));
    assert.deepEqual(args.slice(-4), ['zap.sh', '-cmd', '-autorun', '/zap/wrk/sg/contexts/juice-shop.yaml']);
    assert.ok(args.includes('SG_ZAP_AUTH'));
    assert.ok(!args.some((arg) => arg.startsWith('Bearer')));
  });

  it('runs an API scan of the OpenAPI document with the triage rules', () => {
    const { args } = zapCommand({ mode: 'api', pack, targetUrl: 'http://sut:3000' });
    const scan = args.slice(args.indexOf('zap-api-scan.py'));
    assert.deepEqual(scan, [
      'zap-api-scan.py',
      '-t',
      '/zap/wrk/sg/openapi/juice-shop.yaml',
      '-f',
      'openapi',
      '-O',
      'http://sut:3000',
      '-c',
      'sg/rules.tsv',
      '-J',
      'out/zap-api.json',
    ]);
    assert.ok(args.includes('ZAP_AUTH_HEADER_VALUE'));
  });

  it('explains missing pack settings', () => {
    assert.throws(
      () => zapCommand({ mode: 'baseline', pack: { id: 'demo' }, targetUrl: 'http://sut' }),
      /no security\.zapContext/,
    );
    assert.throws(
      () => apiDefinitionPath({ id: 'demo', security: { apiDefinition: 'docs/api.yaml' } }),
      /must live under security\/zap/,
    );
  });
});

describe('zapEnv', () => {
  it('passes the token through the environment for both scan modes', () => {
    assert.deepEqual(zapEnv('http://sut:3000', { header: 'Authorization', value: 'Bearer t' }), {
      SG_ZAP_TARGET: 'http://sut:3000',
      SG_ZAP_AUTH: 'Bearer t',
      ZAP_AUTH_HEADER: 'Authorization',
      ZAP_AUTH_HEADER_VALUE: 'Bearer t',
    });
  });

  it('names the Cookie header for cookie sessions', () => {
    assert.deepEqual(zapEnv('http://sut', { header: 'Cookie', value: 'PrestaShop-1=abc' }), {
      SG_ZAP_TARGET: 'http://sut',
      SG_ZAP_AUTH: 'PrestaShop-1=abc',
      ZAP_AUTH_HEADER: 'Cookie',
      ZAP_AUTH_HEADER_VALUE: 'PrestaShop-1=abc',
    });
  });

  it('scans as a guest without credentials', () => {
    assert.deepEqual(zapEnv('http://sut:3000', undefined), { SG_ZAP_TARGET: 'http://sut:3000', SG_ZAP_AUTH: '' });
  });
});

const cookie = (name: string, value: string, domain: string) => ({
  name,
  value,
  domain,
  path: '/',
  expires: -1,
  httpOnly: true,
  secure: false,
  sameSite: 'Lax' as const,
});

describe('sessionCredentials', () => {
  const storageState = {
    cookies: [
      cookie('PrestaShop-1', 'abc', 'localhost'),
      cookie('lang', 'en', '.localhost'),
      cookie('tracker', 'x', 'ads.example.com'),
    ],
    origins: [],
  };

  it('prefers the Authorization header, whatever its case (Juice Shop)', () => {
    const session = { headers: { authorization: 'Bearer t' }, storageState };
    assert.deepEqual(sessionCredentials(session, 'http://localhost:3000'), {
      header: 'Authorization',
      value: 'Bearer t',
    });
  });

  it('falls back to the storage-state cookies for the host of the app (PrestaShop)', () => {
    assert.deepEqual(sessionCredentials({ headers: {}, storageState }, 'http://localhost:8080'), {
      header: 'Cookie',
      value: 'PrestaShop-1=abc; lang=en',
    });
    assert.deepEqual(sessionCredentials({ headers: { Cookie: 'sid=1' }, storageState }, 'http://localhost:8080'), {
      header: 'Cookie',
      value: 'sid=1',
    });
  });

  it('gives nothing for a session without either', () => {
    const session = { headers: {}, storageState: { cookies: [], origins: [] } };
    assert.equal(sessionCredentials(session, 'http://localhost:8080'), undefined);
  });

  it('matches cookie domains like a browser', () => {
    const state = { cookies: [cookie('a', '1', '.shop.test'), cookie('b', '2', 'shop.test')], origins: [] };
    assert.equal(cookieHeader(state, 'http://shop.test'), 'a=1; b=2');
    assert.equal(cookieHeader(state, 'http://www.shop.test'), 'a=1');
    assert.equal(cookieHeader(state, 'http://notshop.test'), '');
  });
});
