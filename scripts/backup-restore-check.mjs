#!/usr/bin/env node

import { access, stat } from "node:fs/promises";
import { spawn } from "node:child_process";

const args = new Set(process.argv.slice(2));
const mode = process.argv[2];

function fail(message) {
  console.error(`backup-restore-check: ${message}`);
  process.exitCode = 1;
}

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function assertTemporaryDatabase(url, variableName) {
  const parsed = new URL(url);
  const host = parsed.hostname.toLowerCase();
  const database = parsed.pathname.replace(/^\//, '').toLowerCase();
  const environment = (process.env.NODE_ENV ?? '').toLowerCase();
  const productionMarkers = /prod|production|primary|live/;
  if (environment === 'production' || productionMarkers.test(host) || productionMarkers.test(database)) {
    throw new Error(`${variableName} points to a production-like database; restore checks are blocked`);
  }
  if (!/(^|[-_])test($|[-_])|sandbox|staging|restore|tmp|temporary/.test(database)) {
    throw new Error(`${variableName} database name must identify a temporary/test/staging restore target`);
  }
}

async function run(command, commandArgs, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (code) => code === 0 ? resolve({ stdout, stderr }) : reject(new Error(`${command} exited ${code}: ${stderr.trim()}`)));
  });
}

async function verify() {
  const backup = required('BACKUP_FILE');
  const info = await stat(backup);
  if (!info.isFile() || info.size === 0) throw new Error('BACKUP_FILE must be a non-empty regular file');
  await run('pg_restore', ['--list', backup]);
  const url = process.env.TEST_DATABASE_URL?.trim();
  if (url) {
    assertTemporaryDatabase(url, 'TEST_DATABASE_URL');
    await run('psql', ['--dbname', url, '--set=ON_ERROR_STOP=1', '--no-psqlrc', '--tuples-only', '--command', 'SELECT current_database(), pg_is_in_recovery();']);
  }
  console.log(JSON.stringify({ ok: true, mode: 'verify', backupBytes: info.size, databaseProbe: Boolean(url) }));
}

async function restoreCheck() {
  const backup = required('BACKUP_FILE');
  const target = required('RESTORE_TARGET_DATABASE_URL');
  const source = process.env.SOURCE_DATABASE_URL?.trim();
  await access(backup);
  assertTemporaryDatabase(target, 'RESTORE_TARGET_DATABASE_URL');
  if (source && new URL(source).host === new URL(target).host && new URL(source).pathname === new URL(target).pathname) {
    throw new Error('restore target must differ from SOURCE_DATABASE_URL');
  }
  if (!args.has('--confirm-temporary-target')) throw new Error('pass --confirm-temporary-target to acknowledge the isolated temporary target');
  await run('pg_restore', ['--dbname', target, '--exit-on-error', '--no-owner', '--no-privileges', backup]);
  await run('psql', ['--dbname', target, '--set=ON_ERROR_STOP=1', '--no-psqlrc', '--tuples-only', '--command', 'SELECT current_database(), pg_is_in_recovery();']);
  console.log(JSON.stringify({ ok: true, mode: 'restore-check', target: new URL(target).pathname.replace(/^\//, '') }));
}

try {
  if (mode === 'verify') await verify();
  else if (mode === 'restore-check') await restoreCheck();
  else throw new Error('usage: node scripts/backup-restore-check.mjs verify | restore-check --confirm-temporary-target');
} catch (error) {
  fail(error instanceof Error ? error.message : 'unknown failure');
}
