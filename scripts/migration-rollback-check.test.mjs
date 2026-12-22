import test from "node:test";
import assert from "node:assert/strict";

test("repository scripts remain deterministic and read-only", async () => {
  const source = await (await import("node:fs/promises")).readFile(new URL("./migration-rollback-check.mjs", import.meta.url), "utf8");
  assert.match(source, /BEGIN READ ONLY/);
  assert.match(source, /ROLLBACK;/);
  assert.doesNotMatch(source, /DROP\s+DATABASE|DROP\s+TABLE|TRUNCATE|DELETE\s+FROM/i);
  assert.match(source, /ENVIRONMENT_NAME/);
});

test("backup restore script contains no destructive SQL", async () => {
  const source = await (await import("node:fs/promises")).readFile(new URL("./backup-restore-check.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(source, /DROP\s+DATABASE|DROP\s+TABLE|TRUNCATE|DELETE\s+FROM/i);
  assert.match(source, /confirm-temporary-target/);
});
