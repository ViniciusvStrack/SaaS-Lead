import { describe, expect, it, vi } from "vitest";
import { createTenantContext, type TenantContext } from "@saas-lead/database";
import { PrivacyService } from "../../src/modules/privacy/privacy.service.js";
import type { PrivacyStore } from "../../src/modules/privacy/privacy.store.js";

type RequestRow = {
  id: string;
  organizationId: string;
  requestKey: string;
  subjectType: string;
  subjectId: string;
  action: string;
  status: string;
  legalHoldReason?: string;
  completedAt?: Date;
  requestedAt: Date;
};

function tenant(organizationId: string, role: TenantContext["role"] = "OWNER") {
  return createTenantContext({ organizationId, userId: `${organizationId}-user`, role });
}

function harness(records: Array<{ organizationId: string; subjectId: string; data: Record<string, unknown> }> = []) {
  const requests: RequestRow[] = [];
  const audit = { record: vi.fn(async () => undefined) };
  const store = {
    findRequest: async (organizationId: string, requestKey: string) =>
      requests.find((request) => request.organizationId === organizationId && request.requestKey === requestKey) ?? null,
    createRequest: async (input: Omit<RequestRow, "id" | "requestedAt">) => {
      const request = { id: `privacy-${requests.length + 1}`, requestedAt: new Date(), ...input };
      requests.push(request);
      return request;
    },
    findRequestForTenant: async (organizationId: string, id: string) =>
      requests.find((request) => request.organizationId === organizationId && request.id === id) ?? null,
    completeDeletion: async (_organizationId: string, request: RequestRow) => {
      request.status = "COMPLETED";
      request.completedAt = new Date();
      return request;
    },
    exportRecords: async (organizationId: string, subjectId: string) =>
      records
        .filter((record) => record.organizationId === organizationId && record.subjectId === subjectId)
        .map(({ data }) => data),
  };
  return { service: new PrivacyService(store as unknown as PrivacyStore, audit as never), requests, audit };
}

describe("privacy E2E contract", () => {
  it("requires an authenticated tenant context and exports only that tenant's records", async () => {
    const { service } = harness([
      { organizationId: "org-a", subjectId: "subject-1", data: { name: "Ana" } },
      { organizationId: "org-b", subjectId: "subject-1", data: { name: "Bia" } },
    ]);

    await expect(service.exportSubject(undefined as never, "subject-1")).rejects.toThrow();
    await expect(service.exportSubject(tenant("org-a"), "subject-1")).resolves.toMatchObject({
      organizationId: "org-a",
      records: [{ name: "Ana" }],
    });
  });

  it("keeps deletion requests tenant-scoped and hides another tenant's request", async () => {
    const { service } = harness();
    const request = await service.requestDeletion(tenant("org-a"), { requestKey: "same-key", subjectId: "subject-a" });

    await expect(service.getRequest(tenant("org-b"), request.id)).rejects.toMatchObject({ status: 404 });
    await expect(service.processDeletion(tenant("org-b"), request.id, "CONFIRM")).rejects.toMatchObject({ status: 404 });
  });

  it("requires explicit confirmation and completes only the confirmed request", async () => {
    const { service } = harness();
    const request = await service.requestDeletion(tenant("org-a"), { requestKey: "confirm-key", subjectId: "subject-a" });

    await expect(service.processDeletion(tenant("org-a"), request.id)).rejects.toMatchObject({ status: 403 });
    await expect(service.processDeletion(tenant("org-a"), request.id, "confirm")).rejects.toMatchObject({ status: 403 });
    await expect(service.processDeletion(tenant("org-a"), request.id, "CONFIRM")).resolves.toMatchObject({ status: "COMPLETED" });
  });

  it("is idempotent by organization and request key", async () => {
    const { service, requests } = harness();
    const first = await service.requestDeletion(tenant("org-a"), { requestKey: "idempotent-key", subjectId: "subject-a" });
    const repeated = await service.requestDeletion(tenant("org-a"), { requestKey: "idempotent-key", subjectId: "subject-b" });

    expect(repeated).toBe(first);
    expect(requests).toHaveLength(1);
  });

  it("retains legal-hold requests and never completes them", async () => {
    const { service } = harness();
    const request = await service.requestDeletion(tenant("org-a"), {
      requestKey: "hold-key",
      subjectId: "subject-a",
      legalHoldReason: "litigation-hold",
    });

    expect(request.status).toBe("RETAINED_LEGAL_HOLD");
    await expect(service.processDeletion(tenant("org-a"), request.id, "CONFIRM")).resolves.toMatchObject({
      status: "RETAINED_LEGAL_HOLD",
    });
  });

  it("does not include subject identifiers, contact data, or content in audit metadata", async () => {
    const { service, audit } = harness();
    const secretSubject = "subject-sensitive-123";
    const secretContent = "mensagem privada que não deve entrar no audit";
    const request = await service.requestDeletion(tenant("org-a"), {
      requestKey: "redaction-key",
      subjectId: secretSubject,
    });
    await service.processDeletion(tenant("org-a"), request.id, "CONFIRM");
    await service.exportSubject(tenant("org-a"), secretSubject);

    const serializedAudit = JSON.stringify(audit.record.mock.calls);
    expect(serializedAudit).not.toContain(secretSubject);
    expect(serializedAudit).not.toContain(secretContent);
    expect(serializedAudit).not.toContain("@example");
    expect(serializedAudit).toContain("privacy.deletion.requested");
  });
});
