import { Injectable } from "@nestjs/common";
import type { TenantContext } from "@saas-lead/database";
import { redactAuditMetadata } from "./audit-redaction.js";

export interface AuditEntry {
  organizationId: string;
  actorType: "USER" | "SYSTEM";
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  occurredAt: Date;
}

export interface AuditStore {
  append(entry: AuditEntry): Promise<void>;
}

export interface AuditEvent {
  tenant: TenantContext;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(private readonly store: AuditStore) {}

  async record(event: AuditEvent): Promise<void> {
    const { metadata, ...eventWithoutMetadata } = event;
    const entry: AuditEntry = {
      organizationId: eventWithoutMetadata.tenant.organizationId,
      actorType: "USER",
      actorId: eventWithoutMetadata.tenant.userId,
      action: eventWithoutMetadata.action,
      resourceType: eventWithoutMetadata.resourceType,
      ...(eventWithoutMetadata.resourceId ? { resourceId: eventWithoutMetadata.resourceId } : {}),
      occurredAt: new Date(),
    };
    if (metadata) {
      const sanitizedMetadata = redactAuditMetadata(metadata);
      if (sanitizedMetadata !== undefined) entry.metadata = sanitizedMetadata;
    }
    await this.store.append(entry);
  }
}
