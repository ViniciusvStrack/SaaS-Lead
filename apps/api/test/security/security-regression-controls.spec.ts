import { describe, expect, it } from "vitest";

import { AuthorizationService } from "../../src/modules/auth/authorization.service.js";
import { redactAuditMetadata } from "../../src/modules/audit/audit-redaction.js";
import { RateLimitService } from "../../src/modules/rate-limit/rate-limit.service.js";

describe("security regression controls", () => {
  it("keeps sensitive actions tenant-bound and role-bound", () => {
    const authorization = new AuthorizationService();
    const owner = { userId: "owner-a", organizationId: "org-a", role: "OWNER" as const };
    const admin = { userId: "admin-a", organizationId: "org-a", role: "ADMIN" as const };
    const agent = { userId: "agent-a", organizationId: "org-a", role: "AGENT" as const };

    expect(authorization.authorize("billing.manage", "org-a", owner).allowed).toBe(true);
    expect(authorization.authorize("billing.manage", "org-a", admin).allowed).toBe(false);
    expect(authorization.authorize("jarvis.operate", "org-a", agent).allowed).toBe(false);
    expect(authorization.authorize("whatsapp.manage", { type: "connection", organizationId: "org-b" }, owner)).toEqual({
      allowed: false,
      reason: "tenant_mismatch",
    });
  });

  it("isolates rate-limit buckets and expires them deterministically", () => {
    const limiter = new RateLimitService();
    const scope = { organizationId: "org-a", userId: "user-a", ip: "203.0.113.10" };

    for (let attempt = 0; attempt < 12; attempt += 1) {
      expect(limiter.check("auth", scope, 1_000).allowed).toBe(true);
    }
    const blocked = limiter.check("auth", scope, 1_000);
    expect(blocked).toMatchObject({ allowed: false, remaining: 0, limit: 12 });
    expect(limiter.check("auth", { ...scope, organizationId: "org-b" }, 1_000).allowed).toBe(true);
    expect(limiter.check("auth", scope, 61_001).allowed).toBe(true);
  });

  it("never persists credentials or contact PII in audit metadata", () => {
    const metadata = redactAuditMetadata({
      correlationId: "corr-1",
      authorization: "Bearer top-secret",
      refreshToken: "refresh-secret",
      email: "owner@example.com",
      phone: "+55 (11) 99999-1234",
      nested: { password: "hidden", safe: "kept" },
    });

    expect(metadata).toEqual({
      correlationId: "corr-1",
      authorization: "[REDACTED]",
      refreshToken: "[REDACTED]",
      email: "[REDACTED]",
      phone: "[REDACTED]",
      nested: { password: "[REDACTED]", safe: "kept" },
    });
  });

  it("bounds untrusted audit metadata before it reaches storage", () => {
    const metadata = redactAuditMetadata({
      huge: "x".repeat(2_000),
      deep: { a: { b: { c: { d: { e: { f: "discarded" } } } } } },
      entries: Array.from({ length: 100 }, (_, index) => index),
    });

    expect(String(metadata?.huge)).toHaveLength(512);
    expect(metadata?.deep).toMatchObject({ a: { b: { c: { d: { e: "[REDACTED]" } } } } });
    expect((metadata?.entries as unknown[]).length).toBe(50);
  });
});
