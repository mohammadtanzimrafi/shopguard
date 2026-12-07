import { spawn, type ChildProcess, type StdioOptions } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '@shopguard/core';
import { UsageError } from './cli';

export interface Command {
  command: string;
  args: string[];
  /** Only for Windows .cmd shims, which Node refuses to start without a shell. */
  shell?: boolean;
}

export interface RunOptions {
  env?: NodeJS.ProcessEnv;
  cwd?: string;
}

/** Runs a command with inherited stdio and resolves with its exit code. */
export function run(cmd: Command, options: RunOptions = {}): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = start(cmd, options, 'inherit');
    child.on('error', (error) => reject(notInstalled(cmd.command, error)));
    child.on('close', (code) => resolve(code ?? 1));
  });
}

/** Runs a command quietly and returns its exit code with the combined output, for tools that print a lot. */
export function capture(cmd: Command, options: RunOptions = {}): Promise<{ code: number; output: string }> {
  return new Promise((resolve, reject) => {
    const child = start(cmd, options, ['ignore', 'pipe', 'pipe']);
    const chunks: Buffer[] = [];
    child.stdout?.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.stderr?.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.on('error', (error) => reject(notInstalled(cmd.command, error)));
    child.on('close', (code) => resolve({ code: code ?? 1, output: Buffer.concat(chunks).toString('utf8') }));
  });
}

/**
 * npx without a shell where possible: under `npm run`, npm_execpath points at npm-cli.js and npx-cli.js
 * sits beside it. Elsewhere fall back to the npx on PATH (a .cmd shim on Windows).
 */
export function npx(args: string[], env: NodeJS.ProcessEnv = process.env): Command {
  const npxCli = env.npm_execpath && path.join(path.dirname(env.npm_execpath), 'npx-cli.js');
  if (npxCli && existsSync(npxCli)) return { command: process.execPath, args: [npxCli, ...args] };
  const windows = process.platform === 'win32';
  return { command: windows ? 'npx.cmd' : 'npx', args, shell: windows };
}

/** Playwright's own CLI, started with the current Node binary so no shell or shim is involved. */
export function playwrightCli(args: string[]): Command {
  return { command: process.execPath, args: [require.resolve('@playwright/test/cli'), ...args] };
}

/** One spawn for run() and capture(): a Windows .cmd shim gets its shell and quoted arguments either way. */
function start(cmd: Command, options: RunOptions, stdio: StdioOptions): ChildProcess {
  return spawn(cmd.command, cmd.shell ? cmd.args.map(quoteForCmd) : cmd.args, {
    cwd: options.cwd ?? REPO_ROOT,
    env: options.env ?? process.env,
    stdio,
    shell: cmd.shell ?? false,
  });
}

function quoteForCmd(arg: string): string {
  return /^[\w@%+=:,./\\-]+$/.test(arg) ? arg : `"${arg.replace(/"/g, '""')}"`;
}

function notInstalled(command: string, error: NodeJS.ErrnoException): Error {
  return error.code === 'ENOENT' ? new UsageError(`"${command}" is not installed or not on PATH`) : error;
}
