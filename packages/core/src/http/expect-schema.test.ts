import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { z } from 'zod';
import { SchemaMismatchError, expectSchema, preview } from './expect-schema';

const Product = z.object({ id: z.number(), name: z.string(), tags: z.array(z.string()) });

describe('expectSchema', () => {
  it('returns the parsed data when it matches', () => {
    const product = { id: 1, name: 'Apple Juice', tags: [] };
    assert.deepEqual(expectSchema(Product, product), product);
  });

  it('lists every failing path with what was received', () => {
    assert.throws(
      () => expectSchema(Product, { id: '1', name: 'Apple Juice', tags: ['ok', 2] }, 'GET /api/Products/1'),
      (error: Error) => {
        assert.ok(error instanceof SchemaMismatchError);
        assert.match(error.message, /^GET \/api\/Products\/1 does not match its contract:/);
        assert.match(error.message, /✗ id: .*\n\s+received: "1"/);
        assert.match(error.message, /✗ tags\.1: .*\n\s+received: 2/);
        return true;
      },
    );
  });

  it('reports root-level mismatches', () => {
    assert.throws(() => expectSchema(Product, null), /✗ \(root\)/);
  });
});

describe('preview', () => {
  it('shortens long values', () => {
    const text = preview('x'.repeat(500), 20);
    assert.equal(text.length, 21);
    assert.ok(text.endsWith('…'));
  });

  it('shows undefined explicitly', () => {
    assert.equal(preview(undefined), 'undefined');
  });
});
