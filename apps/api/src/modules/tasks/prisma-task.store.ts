import type { DatabaseClient } from "@saas-lead/database";
import type { TenantContext } from "@saas-lead/database";

export interface TaskFilters {
  organizationId: string;
  status?: string;
  assigneeId?: string;
  opportunityId?: string;
  cursor?: string;
  limit?: number;
}

export interface TaskView {
  id: string;
  organizationId: string;
  opportunityId?: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  assigneeId?: string;
  createdById: string;
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExecutionView {
  id: string;
  taskId: string;
  organizationId: string;
  actorId: string;
  action: string;
  metadata?: unknown;
  occurredAt: Date;
}

export interface TaskWithExecution extends TaskView {
  executions: ExecutionView[];
}

export class PrismaTaskStore {
  constructor(private readonly database: DatabaseClient) {}

  async create(input: {
    organizationId: string;
    opportunityId?: string;
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    assigneeId?: string;
    createdById: string;
    dueDate?: Date;
  }) {
    return this.database.task.create({
      data: {
        organizationId: input.organizationId,
        ...(input.opportunityId ? { opportunityId: input.opportunityId } : {}),
        title: input.title,
        ...(input.description ? { description: input.description } : {}),
        status: input.status ?? "TODO",
        priority: input.priority ?? "MEDIUM",
        ...(input.assigneeId ? { assigneeId: input.assigneeId } : {}),
        createdById: input.createdById,
        ...(input.dueDate ? { dueDate: input.dueDate } : {}),
      },
    });
  }

  async findById(id: string, organizationId: string) {
    return this.database.task.findFirst({
      where: { id, organizationId },
      include: { executions: { orderBy: { occurredAt: "asc" } } },
    });
  }

  async findByOpportunityId(opportunityId: string) {
    return this.database.task.findFirst({
      where: { opportunityId },
    });
  }

  async list(tenant: TenantContext, filters: TaskFilters) {
    const [tasks, total] = await this.database.$transaction([
      this.database.task.findMany({
        where: {
          organizationId: tenant.organizationId,
          ...(filters.status ? { status: filters.status } : {}),
          ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
          ...(filters.opportunityId ? { opportunityId: filters.opportunityId } : {}),
        },
        include: { executions: { orderBy: { occurredAt: "asc" }, take: 5 } },
        orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
        ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
        take: filters.limit ?? 50,
      }),
      this.database.task.count({
        where: {
          organizationId: tenant.organizationId,
          ...(filters.status ? { status: filters.status } : {}),
          ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
          ...(filters.opportunityId ? { opportunityId: filters.opportunityId } : {}),
        },
      }),
    ]);
    return { tasks, total };
  }

  async updateStatus(id: string, organizationId: string, status: string) {
    return this.database.task.update({
      where: { id, organizationId },
      data: { status },
    });
  }

  async delete(id: string, organizationId: string) {
    await this.database.task.delete({ where: { id, organizationId } });
  }

  async createExecution(input: {
    taskId: string;
    organizationId: string;
    actorId: string;
    action: string;
    metadata?: unknown;
  }) {
    return this.database.taskExecution.create({
      data: {
        taskId: input.taskId,
        organizationId: input.organizationId,
        actorId: input.actorId,
        action: input.action,
        ...(input.metadata ? { metadata: input.metadata as unknown } : {}),
      },
      include: { task: true },
    });
  }

  async listExecutions(taskId: string, organizationId: string) {
    return this.database.taskExecution.findMany({
      where: { taskId, organizationId },
      orderBy: { occurredAt: "asc" },
    });
  }
}
