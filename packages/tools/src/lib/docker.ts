import { existsSync, readFileSync } from 'node:fs';
import { chmod, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { REPO_ROOT, fromRoot, readJsonSync, type Sut } from '@shopguard/core';
import { z } from 'zod';
import { UsageError } from './cli';

/** Network every ShopGuard stack and tool container joins; the app answers there as `sut`. */
export const DOCKER_NETWORK = 'sg-net';

const ImagesSchema = z.object({ playwright: z.string().min(1), k6: z.string().min(1), zap: z.string().min(1) });
export type ToolImage = keyof z.infer<typeof ImagesSchema>;

/** Pinned tool image from docker/images.json (kept current by Renovate). */
export function toolImage(name: ToolImage, file = fromRoot('docker', 'images.json')): string {
  const parsed = ImagesSchema.safeParse(readJsonSync(file));
  if (!parsed.success)
    throw new UsageError(`${path.basename(file)} must pin the playwright, k6 and zap images (${file})`);
  return parsed.data[name];
}

/** The image reference compose starts: tag for readability, digest for immutability. */
export function sutImage(sut: Pick<Sut, 'image' | 'tag' | 'digest'>): string {
  return `${sut.image}:${sut.tag}@${sut.digest}`;
}

/** The stack `npm run env:up` starts for a target. */
export function composePath(target: string, root = REPO_ROOT): string {
  return path.join(root, 'docker', `compose.${target}.yml`);
}

/**
 * Where a container on sg-net reaches the app. SG_DOCKER_BASE_URL wins (nightly sets http://sut for PrestaShop).
 * Otherwise: the base URL with host `sut` and the container port that the target's compose file publishes on the
 * base URL's port (PrestaShop '127.0.0.1:8080:80' gives http://sut). Without such a mapping the port is kept,
 * which is right whenever both sides match (Juice Shop '127.0.0.1:3000:3000' gives http://sut:3000).
 */
export function dockerBaseUrl(
  baseURL: string,
  target: string,
  { env = process.env, root = REPO_ROOT }: { env?: NodeJS.ProcessEnv; root?: string } = {},
): string {
  if (env.SG_DOCKER_BASE_URL) return env.SG_DOCKER_BASE_URL.replace(/\/$/, '');
  const url = new URL(baseURL);
  const file = composePath(target, root);
  const hostPort = url.port || (url.protocol === 'https:' ? '443' : '80');
  const containerPort = existsSync(file) ? publishedPort(readFileSync(file, 'utf8'), hostPort) : undefined;
  url.hostname = 'sut';
  if (containerPort) url.port = containerPort;
  return url.toString().replace(/\/$/, '');
}

/** The container port a compose file publishes on a host port, from short-syntax `ports:` entries. */
export function publishedPort(compose: string, hostPort: string): string | undefined {
  const entry = new RegExp(String.raw`^\s*-\s*['"]?(?:[\d.]+:)?${hostPort}:(\d+)(?:/tcp)?['"]?\s*(?:#.*)?$`, 'm');
  return entry.exec(compose)?.[1];
}

export interface Volume {
  host: string;
  container: string;
  readOnly?: boolean;
}

export interface DockerRun {
  image: string;
  /** Arguments after the image name (the entrypoint's arguments). */
  args: string[];
  volumes?: Volume[];
  workdir?: string;
  /** Variable names passed through from the docker CLI's environment, so values never appear in argv or logs. */
  env?: string[];
}

export function dockerRunArgs({ image, args, volumes = [], workdir, env = [] }: DockerRun): string[] {
  return [
    'run',
    '--rm',
    '--network',
    DOCKER_NETWORK,
    ...volumes.flatMap((v) => ['-v', `${v.host}:${v.container}${v.readOnly ? ':ro' : ''}`]),
    ...(workdir ? ['-w', workdir] : []),
    ...env.flatMap((name) => ['-e', name]),
    image,
    ...args,
  ];
}

/** Creates an output folder that a container running as another user can write to. */
export async function writableDir(dir: string): Promise<string> {
  await mkdir(dir, { recursive: true });
  if (process.platform !== 'win32') await chmod(dir, 0o777);
  return dir;
}
