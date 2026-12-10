import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { TenantContext } from "@saas-lead/database";
import { createTenantContext } from "@saas-lead/database";
import { PrismaTaskStore } from "./prisma-task.store.js";

export interface CreateTaskInput {
  organizationId: string;
  opportunityId?: string;
  title: string;
  description?: string;
  priority?: string;
  assigneeId?: string;
  dueDate?: Date;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: string;
  assigneeId?: string;
  dueDate?: Date;
  status?: string;
}

export interface CreateTaskExecutionInput {
  action: string;
  metadata?: unknown;
}

export interface CreateTaskFromOpportunityInput {
  organizationId: string;
  opportunityId: string;
  title: string;
  priority: string;
  knownValue?: number | null;
}

@Injectable()
export class TasksService {
  constructor(private readonly store: PrismaTaskStore) {}

  async create(tenant: TenantContext, input: CreateTaskInput) {
    if (tenant.role !== "OWNER" && tenant.role !== "ADMIN" && tenant.role !== "AGENT") {
      throw new ForbiddenException("Insufficient role to create task");
    }
    if (input.assigneeId && tenant.role !== "OWNER" && tenant.role !== "ADMIN") {
      throw new ForbiddenException("Only OWNER or ADMIN can assign tasks to others");
    }

    const task = await this.store.create({
      organizationId: tenant.organizationId,
      ...(input.opportunityId ? { opportunityId: input.opportunityId } : {}),
      title: input.title,
      ...(input.description ? { description: input.description } : {}),
      priority: input.priority ?? "MEDIUM",
      ...(input.assigneeId ? { assigneeId: input.assigneeId } : {}),
      createdById: tenant.userId,
      ...(input.dueDate ? { dueDate: input.dueDate } : {}),
    });

    await this.store.createExecution({
      taskId: task.id,
      organizationId: tenant.organizationId,
      actorId: tenant.userId,
      action: "CREATED",
      metadata: { title: input.title, priority: input.priority },
    });

    return task;
  }

  async createFromOpportunity(input: CreateTaskFromOpportunityInput): Promise<any> {
    const priorityScore = this.mapPriorityToScore(input.priority);
    const priorityLevel = this.getPriorityLevel(input.priority);

    // Só cria tarefa automática para oportunidades de alta prioridade (URGENT ou HIGH)
    if (priorityScore < SCORE_WEIGHTS.PRIORITY_HIGH) {
      return null;
    }

    // Se a oportunidade já tem uma tarefa associada, não cria outra
    const existingTask = await this.store.findByOpportunityId(input.opportunityId);
    if (existingTask) {
      return existingTask;
    }

    const task = await this.store.create({
      organizationId: input.organizationId,
      opportunityId: input.opportunityId,
      title: input.title,
      priority: input.priority,
      createdById: "system", // Sistema automatizado
    });

    await this.store.createExecution({
      taskId: task.id,
      organizationId: input.organizationId,
      actorId: "system",
      action: "CREATED",
      metadata: { title: input.title, priority: input.priority, knownValue: input.knownValue },
    });

    return task;
  }

  private mapPriorityToScore(priority: string): number {
    switch (priority.toUpperCase()) {
      case "URGENT": return 25;
      case "HIGH": return 20;
      case "MEDIUM": return 10;
      case "LOW": return 5;
      default: return 0;
    }
  }

  private getPriorityLevel(priority: string): string {
    switch (priority.toUpperCase()) {
      case "URGENT": return "CRITICAL";
      case "HIGH": return "HIGH";
      case "MEDIUM": return "MEDIUM";
      case "LOW": return "LOW";
      default: return "MEDIUM";
    }
  }

  async list(tenant: TenantContext, filters: {
    status?: string;
    assigneeId?: string;
    opportunityId?: string;
    cursor?: string;
    limit?: number;
  }) {
    return this.store.list(tenant, {
      organizationId: tenant.organizationId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
      ...(filters.opportunityId ? { opportunityId: filters.opportunityId } : {}),
      ...(filters.cursor ? { cursor: filters.cursor } : {}),
      ...(filters.limit ? { limit: filters.limit } : {}),
    });
  }

  async findById(id: string, tenant: TenantContext) {
    const task = await this.store.findById(id, tenant.organizationId);
    if (!task) throw new NotFoundException("Task not found");
    return task;
  }

  async updateStatus(id: string, tenant: TenantContext, status: string) {
    const validStatuses = ["TODO", "IN_PROGRESS", "DONE", "CANCELED"];
    if (!validStatuses.includes(status)) {
      throw new ForbiddenException(`Invalid status: ${status}`);
    }

    const task = await this.store.findById(id, tenant.organizationId);
    if (!task) throw new NotFoundException("Task not found");

    if (task.status === status) {
      return task;
    }

    const updated = await this.store.updateStatus(id, tenant.organizationId, status);

    await this.store.createExecution({
      taskId: id,
      organizationId: tenant.organizationId,
      actorId: tenant.userId,
      action: status.toUpperCase(),
      metadata: { previousStatus: task.status, newStatus: status },
    });

    return updated;
  }

  async delete(id: string, tenant: TenantContext) {
    const task = await this.store.findById(id, tenant.organizationId);
    if (!task) throw new NotFoundException("Task not found");

    if (tenant.role !== "OWNER" && tenant.role !== "ADMIN" && tenant.userId !== task.createdById) {
      throw new ForbiddenException("Insufficient role to delete task");
    }

    await this.store.delete(id, tenant.organizationId);
  }

  async createExecution(tenant: TenantContext, taskId: string, input: CreateTaskExecutionInput) {
    const task = await this.store.findById(taskId, tenant.organizationId);
    if (!task) throw new NotFoundException("Task not found");

    if (tenant.role !== "OWNER" && tenant.role !== "ADMIN" && tenant.userId !== task.createdById && tenant.userId !== task.assigneeId) {
      throw new ForbiddenException("Insufficient role to execute task action");
    }

    return this.store.createExecution({
      taskId,
      organizationId: tenant.organizationId,
      actorId: tenant.userId,
      action: input.action,
      ...(input.metadata ? { metadata: input.metadata } : {}),
    });
  }

  async listExecutions(taskId: string, tenant: TenantContext) {
    const task = await this.store.findById(taskId, tenant.organizationId);
    if (!task) throw new NotFoundException("Task not found");

    return this.store.listExecutions(taskId, tenant.organizationId);
  }
}
