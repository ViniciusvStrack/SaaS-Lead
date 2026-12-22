import type { DatabaseClient } from "@saas-lead/database";
import type { TaskRecord, TaskRepository } from "./tasks.service.js";

export class PrismaTaskRepository implements TaskRepository {
  constructor(private readonly database: DatabaseClient) {}
  async findByOpportunity(organizationId: string, opportunityId: string) { const row = await this.database.task.findUnique({ where: { organizationId_opportunityId: { organizationId, opportunityId } } }); return row ? this.toRecord(row) : undefined; }
  async list(organizationId: string) { const rows = await this.database.task.findMany({ where: { organizationId }, orderBy: [{ priority: "asc" }, { createdAt: "desc" }] }); return rows.map((row) => this.toRecord(row)); }
  async create(task: Omit<TaskRecord, "id">) { const row = await this.database.task.create({ data: { organizationId: task.organizationId, opportunityId: task.opportunityId || null, title: task.title, content: task.content, status: task.status, priority: task.priority, createdById: task.createdById, ...(task.knownValue === undefined ? {} : { knownValue: task.knownValue }) } }); return this.toRecord(row); }
  private toRecord(row: { id: string; organizationId: string; opportunityId: string | null; title: string; content: string; status: string; priority: string; createdById: string; knownValue: { toString(): string } | null }): TaskRecord { return { id: row.id, organizationId: row.organizationId, opportunityId: row.opportunityId ?? "", title: row.title, content: row.content, status: row.status as "PENDING", priority: row.priority, createdById: row.createdById as "system", ...(row.knownValue ? { knownValue: Number(row.knownValue.toString()) } : {}) }; }
}
