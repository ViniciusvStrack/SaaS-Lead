import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { assertMigrationSafe, requireDatabaseUrl } from "../src/migration-safety.js";

describe("database safety gates", () => {
  it("fails closed when DATABASE_URL is missing, malformed, or not PostgreSQL", () => {
    expect(() => requireDatabaseUrl(undefined)).toThrow("DATABASE_URL is required");
    expect(() => requireDatabaseUrl("not-a-url")).toThrow("valid PostgreSQL URL");
    expect(() => requireDatabaseUrl("redis://localhost/db")).toThrow("PostgreSQL");
    expect(requireDatabaseUrl("postgresql://user:pass@localhost/db")).toContain("postgresql://");
  });

  it("rejects destructive migration statements", () => {
    for (const sql of ["DROP TABLE users", "TRUNCATE TABLE users", "DELETE FROM users"]) {
      expect(() => assertMigrationSafe(sql, "unsafe.sql")).toThrow("unsafe.sql");
    }
  });

  it("allows constraint replacement but requires idempotent seeds", () => {
    expect(() => assertMigrationSafe('ALTER TABLE "A" DROP CONSTRAINT "A_fk"')).not.toThrow();
    expect(() => assertMigrationSafe('INSERT INTO "Plan" ("code") VALUES (\'basic\')')).toThrow("ON CONFLICT");
    expect(() => assertMigrationSafe('INSERT INTO "Plan" ("code") VALUES (\'basic\') ON CONFLICT ("code") DO NOTHING')).not.toThrow();
  });

  it("passes every checked-in migration through the safety gate", async () => {
    const root = resolve(process.cwd(), "prisma/migrations");
    const migrations = await readdir(root, { withFileTypes: true });
    for (const migration of migrations) {
      if (!migration.isDirectory()) continue;
      const file = resolve(root, migration.name, "migration.sql");
      assertMigrationSafe(await readFile(file, "utf8"), `${migration.name}/migration.sql`);
    }
  });
});
