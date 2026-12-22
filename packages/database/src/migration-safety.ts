const REQUIRED_DATABASE_PROTOCOLS = new Set(["postgres:", "postgresql:"]);

export function requireDatabaseUrl(value: string | undefined): string {
  if (!value?.trim()) throw new Error("DATABASE_URL is required for database operations");
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL");
  }
  if (!REQUIRED_DATABASE_PROTOCOLS.has(parsed.protocol)) {
    throw new Error("DATABASE_URL must use PostgreSQL");
  }
  if (!parsed.hostname) throw new Error("DATABASE_URL must include a database host");
  return value;
}

const DESTRUCTIVE_STATEMENTS = /\b(?:DROP\s+TABLE|TRUNCATE(?:\s+TABLE)?|DELETE\s+FROM)\b/iu;
const ALLOWED_CONSTRAINT_DROP = /^\s*ALTER\s+TABLE[\s\S]*?DROP\s+CONSTRAINT/iu;

export function assertMigrationSafe(sql: string, fileName = "migration.sql"): void {
  const normalized = sql.replace(/--.*$/gmu, "");
  const statements = normalized.split(/;\s*(?=(?:DO\s+\$\$|ALTER|CREATE|INSERT|UPDATE|DELETE|DROP|TRUNCATE))/iu);
  for (const statement of statements) {
    if (DESTRUCTIVE_STATEMENTS.test(statement) && !ALLOWED_CONSTRAINT_DROP.test(statement)) {
      throw new Error(`Unsafe destructive statement in ${fileName}; review and approve explicitly`);
    }
  }
  if (/\bINSERT\s+INTO\b/iu.test(normalized) && !/\bON\s+CONFLICT\b/iu.test(normalized)) {
    throw new Error(`Seed INSERT in ${fileName} must be idempotent with ON CONFLICT`);
  }
}

