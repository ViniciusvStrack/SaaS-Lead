import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { TenantContext } from "@saas-lead/database";
import type { AuditService } from "../audit/audit.service.js";
import type { PrivacyStore } from "./privacy.store.js";
@Injectable()
export class PrivacyService {
  constructor(private readonly store: PrivacyStore, private readonly audit: AuditService) {}
  async exportSubject(tenant: TenantContext, subjectId: string) {
    this.requireAdmin(tenant);
    const records = await this.store.exportRecords(tenant.organizationId, subjectId);
    await this.audit.record({
      tenant, action: "privacy.export.completed", resourceType: "privacy_export",
      metadata: { status: "COMPLETED" },
    });
    return { organizationId: tenant.organizationId, subjectId, records, generatedAt: new Date() };
  }
  async requestDeletion(tenant: TenantContext, input: { requestKey: string; subjectId: string; subjectType?: string; legalHoldReason?: string }) { this.requireAdmin(tenant); const existing = await this.store.findRequest(tenant.organizationId, input.requestKey); if (existing) return existing; const request = await this.store.createRequest({ organizationId: tenant.organizationId, requestKey: input.requestKey, subjectType: input.subjectType ?? "CONTACT", subjectId: input.subjectId, action: "DELETE", status: input.legalHoldReason ? "RETAINED_LEGAL_HOLD" : "QUEUED", ...(input.legalHoldReason ? { legalHoldReason: input.legalHoldReason } : {}) }); await this.audit.record({ tenant, action: "privacy.deletion.requested", resourceType: "privacy_request", resourceId: request.id, metadata: { status: request.status } }); return request; }
  async processDeletion(tenant: TenantContext, id: string, confirmation?: string) {
    this.requireAdmin(tenant);
    const request = await this.getRequest(tenant, id);
    if (request.status !== "QUEUED" || request.legalHoldReason) return request;
    if (confirmation !== "CONFIRM") throw new ForbiddenException("Explicit deletion confirmation required");

    const result = await this.store.completeDeletion(tenant.organizationId, request);
    if (result.status === "COMPLETED") {
      await this.audit.record({
        tenant, action: "privacy.deletion.completed", resourceType: "privacy_request",
        resourceId: id, metadata: { status: result.status },
      });
    }
    return result;
  }
  async getRequest(tenant: TenantContext, id: string) { const request = await this.store.findRequestForTenant(tenant.organizationId, id); if (!request) throw new NotFoundException("Privacy request not found"); return request; }
  private requireAdmin(tenant: TenantContext) { if (!tenant?.organizationId || (tenant.role !== "OWNER" && tenant.role !== "ADMIN")) throw new ForbiddenException("Privacy operation requires OWNER or ADMIN"); }
}
