import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { parseArgs } from 'node:util';
import { ConfigError, REPO_ROOT, UnsafeHostError } from '@shopguard/core';
import { UsageError, displayPath, isUserError, oneOf } from './cli';

describe('cli helpers', () => {
  it('recognise user mistakes, which are reported without a stack trace', () => {
    assert.ok(isUserError(new UsageError('x')));
    assert.ok(isUserError(new ConfigError('x')));
    assert.ok(isUserError(new UnsafeHostError('x')));
    const badFlag = (() => {
      try {
        parseArgs({ args: ['--nope'], options: {} });
      } catch (error) {
        return error;
      }
    })();
    assert.ok(isUserError(badFlag));
    assert.equal(isUserError(new TypeError('bug')), false);
  });

  it('narrow a value to the allowed set', () => {
    assert.equal(oneOf('--mode', 'api', ['baseline', 'api'] as const), 'api');
    assert.throws(
      () => oneOf('--mode', 'full', ['baseline', 'api']),
      /--mode must be one of baseline, api \(got "full"\)/,
    );
  });

  it('show repository files relative to the root and anything else in full', () => {
    assert.equal(displayPath(path.join(REPO_ROOT, 'docs', 'rtm.md')), 'docs/rtm.md');
    const outside = path.join(tmpdir(), 'rtm.md');
    assert.equal(displayPath(outside), outside);
  });
});
