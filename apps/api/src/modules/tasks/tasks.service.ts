import { PolicyEngine, type PolicyInput } from "@saas-lead/policy";

export interface CreateTaskFromOpportunityInput { organizationId: string; opportunityId: string; title: string; priority: string; contactId: string; suggestionContent: string; policy: PolicyInput; knownValue?: number | null; }
export interface TaskRecord { id: string; organizationId: string; opportunityId: string; title: string; content: string; status: "PENDING"; priority: string; createdById: "system"; knownValue?: number | null; }
export interface TaskRepository { findByOpportunity(organizationId: string, opportunityId: string): Promise<TaskRecord | undefined>; list(organizationId: string): Promise<TaskRecord[]>; create(task: Omit<TaskRecord, "id">): Promise<TaskRecord>; }

export class TasksService {
  constructor(private readonly repository: TaskRepository, private readonly policy = new PolicyEngine()) {}
  list(organizationId: string): Promise<TaskRecord[]> { return this.repository.list(organizationId); }

  async createFromOpportunity(input: CreateTaskFromOpportunityInput): Promise<TaskRecord | undefined> {
    const decision = this.policy.evaluate(input.policy);
    if (decision.score < 60 || !["URGENT", "HIGH"].includes(input.priority)) return undefined;
    const existing = await this.repository.findByOpportunity(input.organizationId, input.opportunityId);
    if (existing) return existing;
    return this.repository.create({ organizationId: input.organizationId, opportunityId: input.opportunityId, title: `Aprovar envio: ${input.title}`, content: `Oportunidade: ${input.contactId} - ${input.suggestionContent}`, status: "PENDING", priority: input.priority, createdById: "system", ...(input.knownValue === undefined ? {} : { knownValue: input.knownValue }) });
  }
}
