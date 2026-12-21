import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { TenantContext } from "@saas-lead/database";
import type { AuditService } from "../audit/audit.service.js";
import type { PrivacyStore } from "./privacy.store.js";
@Injectable()
export class PrivacyService {
  constructor(private readonly store: PrivacyStore, private readonly audit: AuditService) {}
  async exportSubject(tenant: TenantContext, subjectId: string) { const records = await this.store.exportRecords(tenant.organizationId, subjectId); await this.audit.record({ tenant, action: "privacy.export.completed", resourceType: "privacy_export", metadata: { status: "COMPLETED" } }); return { organizationId: tenant.organizationId, subjectId, records, generatedAt: new Date() }; }
  async requestDeletion(tenant: TenantContext, input: { requestKey: string; subjectId: string; subjectType?: string; legalHoldReason?: string }) { this.requireAdmin(tenant); const existing = await this.store.findRequest(tenant.organizationId, input.requestKey); if (existing) return existing; const request = await this.store.createRequest({ organizationId: tenant.organizationId, requestKey: input.requestKey, subjectType: input.subjectType ?? "CONTACT", subjectId: input.subjectId, action: "DELETE", status: input.legalHoldReason ? "RETAINED_LEGAL_HOLD" : "QUEUED", ...(input.legalHoldReason ? { legalHoldReason: input.legalHoldReason } : {}) }); await this.audit.record({ tenant, action: "privacy.deletion.requested", resourceType: "privacy_request", resourceId: request.id, metadata: { status: request.status } }); return request; }
  async processDeletion(tenant: TenantContext, id: string) { this.requireAdmin(tenant); const request = await this.store.findRequestForTenant(tenant.organizationId, id); if (!request) throw new NotFoundException("Privacy request not found"); if (["RETAINED_LEGAL_HOLD", "COMPLETED"].includes(request.status)) return request; const completed = await this.store.completeDeletion(request); await this.audit.record({ tenant, action: "privacy.deletion.completed", resourceType: "privacy_request", resourceId: id, metadata: { status: completed.status } }); return completed; }
  async getRequest(tenant: TenantContext, id: string) { const request = await this.store.findRequestForTenant(tenant.organizationId, id); if (!request) throw new NotFoundException("Privacy request not found"); return request; }
  private requireAdmin(tenant: TenantContext) { if (tenant.role !== "OWNER" && tenant.role !== "ADMIN") throw new ForbiddenException("Deletion requires OWNER or ADMIN"); }
}
