import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LHCI_PACKAGE, lhciArgs, lighthouseUrls } from './run-lighthouse';

const pack = {
  id: 'juice-shop',
  pages: [
    { name: 'home', path: '/#/search' },
    { name: 'login', path: '/#/login' },
  ],
  perf: { lighthousePages: ['home', 'login'] },
};

describe('run-lighthouse', () => {
  it('measures the pages the pack lists, in order', () => {
    assert.deepEqual(lighthouseUrls(pack, 'http://localhost:3000/'), [
      'http://localhost:3000/#/search',
      'http://localhost:3000/#/login',
    ]);
  });

  it('explains an unknown page or an empty list', () => {
    assert.throws(
      () => lighthouseUrls({ ...pack, perf: { lighthousePages: ['checkout'] } }, 'http://x'),
      /"checkout", which is not a page/,
    );
    assert.throws(() => lighthouseUrls({ ...pack, perf: {} }, 'http://x'), /lists no perf\.lighthousePages/);
  });

  it('runs the pinned LHCI with the repository budgets and a filesystem upload', () => {
    assert.deepEqual(lhciArgs(['http://localhost:3000/#/login']), [
      '--yes',
      LHCI_PACKAGE,
      'autorun',
      '--config=perf/lighthouse/lighthouserc.json',
      '--collect.url=http://localhost:3000/#/login',
      '--upload.target=filesystem',
      '--upload.outputDir=reports/lighthouse',
    ]);
  });
});
