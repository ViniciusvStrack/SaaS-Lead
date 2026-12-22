import { createHash } from "node:crypto";

/** Fail-closed identity validation shared by every tenant-scoped worker job. */
export function requireTenantId(value: unknown, field = "organizationId"): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.trim() !== value) {
    throw new Error(`Invalid ${field}: tenant identity is required`);
  }
  return value;
}

export function requireJobIdentity<T extends { organizationId?: unknown }>(job: T): asserts job is T & { organizationId: string } {
  requireTenantId(job.organizationId);
}

export function deterministicTenantJobId(queue: string, organizationId: string, sourceId: string): string {
  requireTenantId(organizationId);
  if (typeof sourceId !== "string" || sourceId.trim().length === 0 || sourceId.trim() !== sourceId) {
    throw new Error("Invalid source job identity");
  }
  return `${queue}:${createHash("sha256").update(`${organizationId}:${sourceId}`).digest("hex")}`;
}
