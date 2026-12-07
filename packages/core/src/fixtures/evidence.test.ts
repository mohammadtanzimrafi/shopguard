import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sanitizeHar } from './evidence';

const har = () => ({
  log: {
    entries: [
      {
        request: {
          url: 'http://localhost:3000/rest/user/login?password=pw&session_id=s1&page=2&current=old&new=next&repeat=next&newsletter=1',
          headers: [
            { name: 'Authorization', value: 'Bearer eyJ.secret' },
            { name: 'Accept', value: 'application/json' },
          ],
          cookies: [{ name: 'token', value: 'eyJ.secret' }],
          queryString: [
            { name: 'password', value: 'pw' },
            { name: 'page', value: '2' },
          ],
          postData: {
            text: JSON.stringify({ email: 'a@shopguard.test', password: 'pw', nested: { securityAnswer: 'x' } }),
          },
        },
        response: {
          headers: [{ name: 'Set-Cookie', value: 'token=eyJ.secret' }],
          cookies: [{ name: 'token', value: 'eyJ.secret' }],
        },
      },
    ],
  },
});

describe('sanitizeHar', () => {
  const [entry] = sanitizeHar(har()).log.entries;

  it('masks credentials in headers and cookies but keeps harmless headers', () => {
    assert.deepEqual(entry?.request.headers, [
      { name: 'Authorization', value: '***' },
      { name: 'Accept', value: 'application/json' },
    ]);
    assert.equal(entry?.request.cookies[0]?.value, '***');
    assert.equal(entry?.response.headers[0]?.value, '***');
    assert.equal(entry?.response.cookies[0]?.value, '***');
  });

  it('masks secret query parameters in the URL and the query list', () => {
    const url = new URL(entry?.request.url ?? '');
    assert.equal(url.searchParams.get('password'), '***');
    assert.equal(url.searchParams.get('session_id'), '***');
    assert.equal(url.searchParams.get('page'), '2');
    for (const field of ['current', 'new', 'repeat']) assert.equal(url.searchParams.get(field), '***', field);
    assert.equal(url.searchParams.get('newsletter'), '1');
    assert.deepEqual(entry?.request.queryString, [
      { name: 'password', value: '***' },
      { name: 'page', value: '2' },
    ]);
  });

  it('masks secret keys at any depth of a JSON body', () => {
    const body: unknown = JSON.parse(entry?.request.postData.text ?? '{}');
    assert.deepEqual(body, { email: 'a@shopguard.test', password: '***', nested: { securityAnswer: '***' } });
  });

  it('masks secret fields of a form body', () => {
    const form = {
      log: { entries: [{ request: { postData: { text: 'email=a%40b.test&password=pw' } }, response: {} }] },
    };
    assert.equal(sanitizeHar(form).log.entries[0]?.request.postData.text, 'email=a%40b.test&password=***');
  });

  it('leaves a plain-text body exactly as it was sent', () => {
    const plain = { log: { entries: [{ request: { postData: { text: 'a b' } }, response: {} }] } };
    assert.equal(sanitizeHar(plain).log.entries[0]?.request.postData.text, 'a b');
  });
});
