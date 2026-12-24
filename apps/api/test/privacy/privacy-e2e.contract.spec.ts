import { describe, expect, it, vi } from "vitest";
import { createTenantContext, type TenantContext } from "@saas-lead/database";
import { PrivacyService } from "../../src/modules/privacy/privacy.service.js";
import { PrismaPrivacyStore, type PrivacyStore } from "../../src/modules/privacy/privacy.store.js";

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

    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({
      action: "privacy.deletion.completed", resourceId: request.id, metadata: { status: "COMPLETED" },
    }));
    const serializedAudit = JSON.stringify(audit.record.mock.calls);
    expect(serializedAudit).not.toContain(secretSubject);
    expect(serializedAudit).not.toContain(secretContent);
    expect(serializedAudit).not.toContain("@example");
    expect(serializedAudit).toContain("privacy.deletion.requested");
  });
});

describe("Prisma privacy safeguards", () => {
  it("restricts contact lookup to admins and scopes it by organization and subject", async () => {
    const data = { id: "s", displayName: "Ana", externalContactId: "external" };
    const findFirst = vi.fn().mockResolvedValueOnce(data).mockResolvedValueOnce(null);
    const store = new PrismaPrivacyStore({ contact: { findFirst } } as never);
    const service = new PrivacyService(store, { record: vi.fn() } as never);

    await expect(service.exportSubject(tenant("a", "AGENT"), "s")).rejects.toMatchObject({ status: 403 });
    expect(findFirst).not.toHaveBeenCalled();
    expect((await service.exportSubject(tenant("a", "ADMIN"), "s")).records).toEqual([{ kind: "contact", data }]);
    expect(findFirst).toHaveBeenCalledWith({
      where: { organizationId: "a", id: "s" },
      select: { id: true, displayName: true, externalContactId: true },
    });
    expect((await service.exportSubject(tenant("b"), "s")).records).toEqual([]);
  });

  it("returns 503 without writes or completion audit even after confirmation", async () => {
    const request = { id: "r", organizationId: "a", status: "QUEUED", completedAt: null };
    const update = vi.fn();
    const remove = vi.fn();
    const store = new PrismaPrivacyStore({
      privacyRequest: { findFirst: vi.fn().mockResolvedValue(request), update },
      contact: { delete: remove, deleteMany: remove },
    } as never);
    const audit = { record: vi.fn() };
    const service = new PrivacyService(store, audit as never);

    await expect(service.processDeletion(tenant("a"), "r", "CONFIRM")).rejects.toMatchObject({ status: 503 });
    expect(request).toMatchObject({ status: "QUEUED", completedAt: null });
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });
});
