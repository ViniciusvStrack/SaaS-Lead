import { describe, expect, it, vi } from "vitest";
import { SecurityAuditService } from "../../src/modules/audit/audit-security.service.js";

describe("SecurityAuditService", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("detecta META_APP_SECRET não configurado", async () => {
    delete process.env.META_APP_SECRET;
    const service = new SecurityAuditService();
    const report = await service.audit();

    expect(report.issues.some(i => i.code === "META_APP_SECRET_NOT_CONFIGURED" || i.reason?.includes("META_APP_SECRET"))).toBe(true);
  });

  it("detecta META_WEBHOOK_VERIFY_TOKEN não configurado", async () => {
    delete process.env.META_WEBHOOK_VERIFY_TOKEN;
    const service = new SecurityAuditService();
    const report = await service.audit();

    expect(report.issues.some(i => i.reason?.includes("META_WEBHOOK_VERIFY_TOKEN"))).toBe(true);
  });

  it("detecta META_ACCESS_TOKEN não configurado", async () => {
    delete process.env.META_ACCESS_TOKEN;
    const service = new SecurityAuditService();
    const report = await service.audit();

    expect(report.issues.some(i => i.reason?.includes("META_ACCESS_TOKEN"))).toBe(true);
  });

  it("aprova quando todas as configurações estão presentes", async () => {
    process.env.META_APP_SECRET = "secret-key-123";
    process.env.META_WEBHOOK_VERIFY_TOKEN = "verify-token-456";
    process.env.META_ACCESS_TOKEN = "access-token-789";
    const service = new SecurityAuditService();
    const report = await service.audit();

    expect(report.passed).toBe(true);
    expect(report.issues.filter(i => i.severity === "critical")).toHaveLength(0);
  });
});
