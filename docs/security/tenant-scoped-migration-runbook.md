# Tenant-scoped relations: migration and rollback harness

Migration: `20261222200000_tenant_scoped_relations`

## Safety contract

This migration is **forward-only** in production. Its preflight refuses to add
composite foreign keys when existing data contains a cross-tenant relation. It
must never repair ownership implicitly.

The harness verifies that the Prisma schema, preflight checks, and composite
foreign keys describe the same critical relation set.

## Pre-deploy gate

Run against a disposable clone of the target database:

```powershell
$env:DATABASE_URL = "postgresql://.../saas_lead_clone"
pnpm --filter @saas-lead/database exec prisma validate --config prisma.config.ts
pnpm --filter @saas-lead/database test -- tenant-migration-harness.spec.ts tenant-constraints.spec.ts
pnpm --filter @saas-lead/database exec prisma migrate diff --from-url $env:DATABASE_URL --to-schema-datamodel prisma/schema.prisma --script
```

Capture the output and verify a backup before `prisma migrate deploy`.
If the migration raises `tenant constraint migration blocked`, stop the release
and repair the identified rows through a separately reviewed data migration.

## Rollback harness

There is no destructive down migration. Rollback means deploying the previous
application version while retaining the new constraints. Before migration,
create and verify a backup (`pg_restore --list`), record the migration checksum,
and run the harness against the clone.

After migration, run the harness again and exercise one transaction per
protected relation. If the application regresses, roll back the application
release, not the database constraints. Mark the incident `ROLLBACK_BLOCKED` if
the prior release cannot operate with them; restore the approved backup only
through the disaster-recovery runbook.

## Evidence

The review requires the backup identifier, migration checksum, preflight result,
post-migration constraint list, test output, and rollback decision.
