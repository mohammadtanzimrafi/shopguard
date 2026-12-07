import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { dockerBaseUrl, dockerRunArgs, publishedPort, sutImage, toolImage } from './docker';

describe('docker helpers', () => {
  it('pins the app image by tag and digest', () => {
    assert.equal(
      sutImage({ image: 'bkimminich/juice-shop', tag: 'v20.2.0', digest: 'sha256:abc' }),
      'bkimminich/juice-shop:v20.2.0@sha256:abc',
    );
  });

  it('reaches the app as `sut` on the container port its compose file publishes', () => {
    assert.equal(dockerBaseUrl('http://localhost:3000', 'juice-shop', { env: {} }), 'http://sut:3000');
    assert.equal(dockerBaseUrl('http://localhost:8080', 'prestashop', { env: {} }), 'http://sut');
  });

  it('keeps the port without a compose mapping and lets SG_DOCKER_BASE_URL win', () => {
    assert.equal(dockerBaseUrl('http://127.0.0.1:8080/shop/', 'no-such-target', { env: {} }), 'http://sut:8080/shop');
    const env = { SG_DOCKER_BASE_URL: 'http://sut/' };
    assert.equal(dockerBaseUrl('http://localhost:8080', 'prestashop', { env }), 'http://sut');
  });

  it('finds the container port of a short-syntax port entry', () => {
    const compose = 'ports:\n  - \'127.0.0.1:8080:80\'\n  - "9000:9001/tcp" # admin\n  - 18081:81\n';
    assert.equal(publishedPort(compose, '8080'), '80');
    assert.equal(publishedPort(compose, '9000'), '9001');
    assert.equal(publishedPort(compose, '8081'), undefined);
  });

  it('builds docker run arguments with read-only mounts and env passed by name only', () => {
    const args = dockerRunArgs({
      image: 'grafana/k6:2.4.0',
      args: ['run', 'script.js'],
      volumes: [
        { host: '/repo', container: '/work' },
        { host: '/repo/security', container: '/zap/wrk/sg', readOnly: true },
      ],
      workdir: '/work',
      env: ['SG_BASE_URL', 'SG_ZAP_AUTH'],
    });
    assert.deepEqual(args, [
      'run',
      '--rm',
      '--network',
      'sg-net',
      '-v',
      '/repo:/work',
      '-v',
      '/repo/security:/zap/wrk/sg:ro',
      '-w',
      '/work',
      '-e',
      'SG_BASE_URL',
      '-e',
      'SG_ZAP_AUTH',
      'grafana/k6:2.4.0',
      'run',
      'script.js',
    ]);
  });

  it('reads pinned tool images and explains a missing pin', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'sg-images-'));
    const file = path.join(dir, 'images.json');
    await writeFile(file, JSON.stringify({ playwright: 'pw:1', k6: 'k6:2', zap: 'zap:3' }));
    assert.equal(toolImage('zap', file), 'zap:3');
    await writeFile(file, JSON.stringify({ k6: 'k6:2' }));
    assert.throws(() => toolImage('k6', file), /must pin the playwright, k6 and zap images/);
  });
});
