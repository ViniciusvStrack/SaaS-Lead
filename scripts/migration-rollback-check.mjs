#!/usr/bin/env node

import { spawn } from "node:child_process";

const args = new Set(process.argv.slice(2));

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function environmentName(value) {
  const normalized = value.trim().toLowerCase();
  if (!/^[a-z][a-z0-9-]{1,30}$/.test(normalized)) {
    throw new Error("ENVIRONMENT_NAME must use lowercase letters, numbers and hyphens");
  }
  if (!new Set(["local", "test", "staging", "production"]).has(normalized)) {
    throw new Error("ENVIRONMENT_NAME must be local, test, staging or production");
  }
  return normalized;
}

function assertTarget(url, environment) {
  const parsed = new URL(url);
  if (!/^postgres(ql)?$/.test(parsed.protocol.replace(":", ""))) {
    throw new Error("ROLLBACK_DATABASE_URL must use PostgreSQL");
  }
  const database = parsed.pathname.slice(1).toLowerCase();
  if (!database || /prod|production|primary|live/.test(database)) {
    throw new Error("rollback preflight rejects production-like database names");
  }
  if (environment === "production") {
    throw new Error("rollback preflight is read-only and cannot target production");
  }
  if (!["test", "staging"].includes(environment) && !/(test|staging|restore|tmp)/.test(database)) {
    throw new Error("rollback target must identify a test, staging, restore or temporary database");
  }
}

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code) => code === 0 ? resolve() : reject(new Error(`${command} exited ${code}: ${stderr.trim()}`)));
  });
}

try {
  if (!args.has("--read-only")) throw new Error("pass --read-only to acknowledge that no rollback mutation is performed");
  const environment = environmentName(required("ENVIRONMENT_NAME"));
  const databaseUrl = required("ROLLBACK_DATABASE_URL");
  assertTarget(databaseUrl, environment);
  const query = "BEGIN READ ONLY; SELECT current_database(), current_schema(), current_setting('server_version'); ROLLBACK;";
  await run("psql", ["--dbname", databaseUrl, "--set=ON_ERROR_STOP=1", "--no-psqlrc", "--tuples-only", "--command", query]);
  console.log(JSON.stringify({ ok: true, environment, mode: "read-only-preflight" }));
} catch (error) {
  console.error(`migration-rollback-check: ${error instanceof Error ? error.message : "unknown failure"}`);
  process.exitCode = 1;
}
