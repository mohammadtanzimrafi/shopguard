import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { compact, deepFreeze, deepMerge, isPlainObject, toArray } from './objects';

describe('deepMerge', () => {
  it('lets later layers win and merges nested objects', () => {
    const merged = deepMerge({ a: 1, nested: { x: 1, y: 1 } }, { nested: { y: 2 } }, { b: 3 });
    assert.deepEqual(merged, { a: 1, b: 3, nested: { x: 1, y: 2 } });
  });

  it('never lets undefined overwrite a value and skips missing layers', () => {
    assert.deepEqual(deepMerge({ a: 1 }, undefined, { a: undefined }), { a: 1 });
  });

  it('replaces arrays instead of concatenating them', () => {
    assert.deepEqual(deepMerge({ list: [1, 2] }, { list: [3] }), { list: [3] });
  });

  it('does not mutate its inputs', () => {
    const base = { nested: { x: 1 } };
    deepMerge(base, { nested: { x: 2 } });
    assert.deepEqual(base, { nested: { x: 1 } });
  });
});

describe('compact', () => {
  it('drops undefined values and empty nested objects', () => {
    assert.deepEqual(compact({ a: undefined, b: 0, c: { d: undefined }, e: { f: '' } }), { b: 0, e: { f: '' } });
  });

  it('returns undefined when nothing is left', () => {
    assert.equal(compact({ a: undefined, b: { c: undefined } }), undefined);
  });
});

describe('deepFreeze', () => {
  it('freezes the whole graph', () => {
    const value = deepFreeze({ a: { b: [1] } });
    assert.ok(Object.isFrozen(value.a));
    assert.ok(Object.isFrozen(value.a.b));
  });
});

describe('helpers', () => {
  it('recognises only plain objects', () => {
    assert.equal(isPlainObject({}), true);
    assert.equal(isPlainObject([]), false);
    assert.equal(isPlainObject(new Date()), false);
    assert.equal(isPlainObject(null), false);
  });

  it('wraps single values in arrays', () => {
    assert.deepEqual(toArray(undefined), []);
    assert.deepEqual(toArray('a'), ['a']);
    assert.deepEqual(toArray(['a', 'b']), ['a', 'b']);
  });
});
