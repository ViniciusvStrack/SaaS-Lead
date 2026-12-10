import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Inject,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UnauthorizedException,
} from "@nestjs/common";
import type { DatabaseClient, TenantContext } from "@saas-lead/database";
import { SessionService } from "../auth/session.service.js";
import { TasksService } from "./tasks.service.js";

@Controller("tasks")
export class TasksController {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject("TASKS_DATABASE") private readonly database: DatabaseClient,
    @Inject(TasksService) private readonly service: TasksService,
  ) {}

  private async organizationId(cookie: string | undefined): Promise<string> {
    const token = cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length);
    const session = await this.sessions.requireSession(token);
    return session.organizationId;
  }

  private async tenant(cookie: string | undefined): Promise<TenantContext> {
    const token = cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length);
    const session = await this.sessions.requireSession(token);
    return createTenantContext(session);
  }

  @Get()
  async list(
    @Headers("cookie") cookie: string | undefined,
    @Query("status") status?: string,
    @Query("assigneeId") assigneeId?: string,
    @Query("opportunityId") opportunityId?: string,
    @Query("cursor") cursor?: string,
    @Query("limit") limit?: string,
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.list(tenant, {
      status,
      assigneeId,
      opportunityId,
      ...(cursor ? { cursor } : {}),
      ...(limit ? { limit: parseInt(limit, 10) } : {}),
    });
  }

  @Post()
  async create(
    @Headers("cookie") cookie: string | undefined,
    @Body() body: {
      opportunityId?: string;
      title: string;
      description?: string;
      priority?: string;
      assigneeId?: string;
      dueDate?: string;
    },
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.create(tenant, {
      ...(body.opportunityId ? { opportunityId: body.opportunityId } : {}),
      title: body.title,
      ...(body.description ? { description: body.description } : {}),
      ...(body.priority ? { priority: body.priority } : {}),
      ...(body.assigneeId ? { assigneeId: body.assigneeId } : {}),
      ...(body.dueDate ? { dueDate: new Date(body.dueDate) } : {}),
    });
  }

  @Get(":id")
  async findById(@Headers("cookie") cookie: string | undefined, @Param("id", new ParseUUIDPipe()) id: string) {
    const tenant = await this.tenant(cookie);
    return this.service.findById(id, tenant);
  }

  @Put(":id/status")
  async updateStatus(
    @Headers("cookie") cookie: string | undefined,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: { status: string },
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.updateStatus(id, tenant, body.status);
  }

  @Delete(":id")
  async delete(@Headers("cookie") cookie: string | undefined, @Param("id", new ParseUUIDPipe()) id: string) {
    const tenant = await this.tenant(cookie);
    await this.service.delete(id, tenant);
    return { deleted: true };
  }

  @Post(":id/executions")
  async createExecution(
    @Headers("cookie") cookie: string | undefined,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() body: { action: string; metadata?: unknown },
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.createExecution(tenant, id, {
      action: body.action,
      ...(body.metadata ? { metadata: body.metadata } : {}),
    });
  }

  @Get(":id/executions")
  async listExecutions(@Headers("cookie") cookie: string | undefined, @Param("id", new ParseUUIDPipe()) id: string) {
    const tenant = await this.tenant(cookie);
    return this.service.listExecutions(id, tenant);
  }
}

