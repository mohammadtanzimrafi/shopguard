import assert from 'node:assert/strict';
import { readFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { displayName, scaffoldTarget, substitute, templateVars } from './new-target';

describe('template variables', () => {
  it('derive a display name and the port from the base URL', () => {
    assert.equal(displayName('acme-shop'), 'Acme Shop');
    assert.deepEqual(templateVars('acme-shop', 'Acme Shop', 'http://localhost:8080/'), {
      __TARGET_ID__: 'acme-shop',
      __TARGET_NAME__: 'Acme Shop',
      __BASE_URL__: 'http://localhost:8080',
      __PORT__: '8080',
    });
    assert.equal(templateVars('a', 'A', 'https://shop.test').__PORT__, '443');
  });

  it('refuses a base URL that is not http or https', () => {
    assert.throws(() => templateVars('a', 'A', 'localhost:8080'), /--base-url must/);
    assert.throws(() => templateVars('a', 'A', 'ftp://shop.test'), /http or https/);
  });

  it('replaces every occurrence of every placeholder', () => {
    assert.equal(substitute('__A__ and __A__ then __B__', { __A__: 'x', __B__: 'y' }), 'x and x then y');
  });
});

describe('scaffoldTarget', () => {
  it('writes a pack and a compose file with no placeholder left', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'sg-scaffold-'));
    const created = await scaffoldTarget({ id: 'acme-shop', baseURL: 'http://localhost:8080', root });

    assert.deepEqual(created, [
      'docker/compose.acme-shop.yml',
      'targets/acme-shop/README.md',
      'targets/acme-shop/auth.ts',
      'targets/acme-shop/package.json',
      'targets/acme-shop/sut.json',
      'targets/acme-shop/target.ts',
      'targets/acme-shop/tests/api/health.spec.ts',
    ]);
    for (const file of created) assert.doesNotMatch(await readFile(path.join(root, file), 'utf8'), /__[A-Z_]+__/, file);

    const pkg = JSON.parse(await readFile(path.join(root, 'targets/acme-shop/package.json'), 'utf8')) as {
      name: string;
    };
    assert.equal(pkg.name, '@shopguard/target-acme-shop');
    assert.match(
      await readFile(path.join(root, 'targets/acme-shop/target.ts'), 'utf8'),
      /id: 'acme-shop',\n\s+name: 'Acme Shop'/,
    );
    assert.match(await readFile(path.join(root, 'docker/compose.acme-shop.yml'), 'utf8'), /'127\.0\.0\.1:8080:8080'/);
  });

  it('never overwrites an existing target and validates the id', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'sg-scaffold-'));
    await scaffoldTarget({ id: 'acme-shop', baseURL: 'http://localhost:8080', root });
    await assert.rejects(
      scaffoldTarget({ id: 'acme-shop', baseURL: 'http://localhost:8080', root }),
      /targets.acme-shop already exists/,
    );
    await assert.rejects(scaffoldTarget({ id: 'Acme Shop', baseURL: 'http://localhost:8080', root }), /lower-case id/);
  });
});
