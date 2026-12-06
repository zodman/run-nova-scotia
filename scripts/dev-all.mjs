#!/usr/bin/env node

/**
 * dev-all.mjs
 *
 * Launches PocketBase (http://127.0.0.1:8090) and Vite dev server (http://localhost:3000)
 * in parallel with prefixed output and graceful shutdown on Ctrl+C.
 * Cross-platform (Windows PowerShell, macOS, Linux).
 */

import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const isWin = process.platform === 'win32';
const pbBin = path.join(rootDir, 'pocketbase', isWin ? 'pocketbase.exe' : 'pocketbase');

if (!fs.existsSync(pbBin)) {
  console.error(`❌ PocketBase binary not found at: ${pbBin}`);
  console.error('   Download PocketBase into pocketbase/ before running "npm run dev:all".');
  process.exit(1);
}

const pbArgs = [
  'serve',
  '--http=127.0.0.1:8090',
  `--dir=${path.join(rootDir, 'pocketbase', 'pb_data')}`,
  `--hooksDir=${path.join(rootDir, 'pocketbase', 'pb_hooks')}`,
  `--migrationsDir=${path.join(rootDir, 'pocketbase', 'pb_migrations')}`,
];

const viteBin = path.join(rootDir, 'node_modules', '.bin', isWin ? 'vite.cmd' : 'vite');

const children = [];

function pipeWithPrefix(stream, prefix, isErr = false) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (isErr) console.error(`${prefix} ${line}`);
      else console.log(`${prefix} ${line}`);
    }
  });
  stream.on('end', () => {
    if (buffer) {
      if (isErr) console.error(`${prefix} ${buffer}`);
      else console.log(`${prefix} ${buffer}`);
    }
  });
}

function launch(name, command, args, extraEnv = {}) {
  const proc = spawn(command, args, {
    cwd: rootDir,
    shell: isWin && command.endsWith('.cmd'),
    env: { ...process.env, ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  pipeWithPrefix(proc.stdout, `[${name}]`, false);
  pipeWithPrefix(proc.stderr, `[${name}]`, true);
  children.push(proc);
  return proc;
}

console.log('🚀 Starting PocketBase (127.0.0.1:8090) + Vite (localhost:3000) in parallel...\n');

const pbProc = launch('PB  ', pbBin, pbArgs);
const viteProc = launch('VITE', viteBin, [], {
  VITE_POCKETBASE_URL: process.env.VITE_POCKETBASE_URL || 'http://127.0.0.1:8090',
  VITE_USE_POCKETBASE: process.env.VITE_USE_POCKETBASE || 'true',
});

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\n🛑 Stopping PocketBase and Vite...');
  for (const child of children) {
    try {
      if (!child.killed) child.kill('SIGTERM');
    } catch {
      // ignore
    }
  }
  setTimeout(() => process.exit(code), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

pbProc.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[PB  ] exited with code ${code}`);
    shutdown(code || 1);
  }
});

viteProc.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[VITE] exited with code ${code}`);
    shutdown(code || 0);
  }
});
