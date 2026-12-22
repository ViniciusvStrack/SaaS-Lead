export interface AuditDecisionInput { actorId: string; action: string; targetType: string; targetId: string; organizationId: string; decision: string; reasoning: string; confidence?: number; metadata?: Record<string, unknown>; }
export interface AuditDecision extends AuditDecisionInput { id: string; createdAt: Date; }
export interface AuditDecisionRepository { create(input: AuditDecision): Promise<AuditDecision>; list(organizationId: string, filter?: { actorId?: string; targetId?: string; from?: Date; to?: Date }): Promise<AuditDecision[]>; }

export class AuditDecisionService {
  constructor(private readonly repository: AuditDecisionRepository, private readonly now = () => new Date()) {}
  async record(input: AuditDecisionInput) { if (input.confidence !== undefined && (input.confidence < 0 || input.confidence > 1)) throw new Error("confidence must be between 0 and 1"); return this.repository.create({ ...input, id: crypto.randomUUID(), createdAt: this.now() }); }
  list(organizationId: string, filter?: { actorId?: string; targetId?: string; from?: Date; to?: Date }) { return this.repository.list(organizationId, filter); }
}

export class InMemoryAuditDecisionRepository implements AuditDecisionRepository {
  private readonly records: AuditDecision[] = [];
  async create(input: AuditDecision) { this.records.push(Object.freeze({ ...input })); return input; }
  async list(organizationId: string, filter: { actorId?: string; targetId?: string; from?: Date; to?: Date } = {}) { return this.records.filter((record) => record.organizationId === organizationId && (!filter.actorId || record.actorId === filter.actorId) && (!filter.targetId || record.targetId === filter.targetId) && (!filter.from || record.createdAt >= filter.from) && (!filter.to || record.createdAt < filter.to)).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); }
}
