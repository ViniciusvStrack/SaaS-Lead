import { redactAuditMetadata } from "./audit-redaction.js";

export interface AuditDecisionInput { actorId: string; action: string; targetType: string; targetId: string; organizationId: string; decision: string; reasoning: string; confidence?: number; metadata?: Record<string, unknown>; }
export interface AuditDecision extends AuditDecisionInput { id: string; createdAt: Date; }
export interface AuditDecisionRepository { create(input: AuditDecision): Promise<AuditDecision>; list(organizationId: string, filter?: { actorId?: string; targetId?: string; from?: Date; to?: Date; limit?: number }): Promise<AuditDecision[]>; }

export class AuditDecisionService {
  constructor(private readonly repository: AuditDecisionRepository, private readonly now = () => new Date()) {}
  async record(input: AuditDecisionInput) {
    if (input.confidence !== undefined && (input.confidence < 0 || input.confidence > 1)) throw new Error("confidence must be between 0 and 1");
    const { metadata, ...inputWithoutMetadata } = input;
    const decision: AuditDecision = { ...inputWithoutMetadata, id: crypto.randomUUID(), createdAt: this.now() };
    if (metadata) {
      const sanitizedMetadata = redactAuditMetadata(metadata);
      if (sanitizedMetadata !== undefined) decision.metadata = sanitizedMetadata;
    }
    return this.repository.create(decision);
  }
  list(organizationId: string, filter?: { actorId?: string; targetId?: string; from?: Date; to?: Date; limit?: number }) { const limit = Math.min(Math.max(filter?.limit ?? 50, 1), 100); return this.repository.list(organizationId, { ...filter, limit }); }
}

export class InMemoryAuditDecisionRepository implements AuditDecisionRepository {
  private readonly records: AuditDecision[] = [];
  async create(input: AuditDecision) { this.records.push(Object.freeze({ ...input })); return input; }
  async list(organizationId: string, filter: { actorId?: string; targetId?: string; from?: Date; to?: Date; limit?: number } = {}) { return this.records.filter((record) => record.organizationId === organizationId && (!filter.actorId || record.actorId === filter.actorId) && (!filter.targetId || record.targetId === filter.targetId) && (!filter.from || record.createdAt >= filter.from) && (!filter.to || record.createdAt < filter.to)).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, filter.limit ?? 50); }
}
