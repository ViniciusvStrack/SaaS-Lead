import {
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { SessionService } from "../auth/session.service.js";
import { ConfirmationService } from "./confirmation.service.js";
import type { CreateConfirmationInput, ConfirmationDecisionInput } from "./confirmation.service.js";

@Controller("approvals")
export class ConfirmationController {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(ConfirmationService) private readonly service: ConfirmationService,
  ) {}

  private async tenant(cookie: string | undefined): Promise<{ organizationId: string; userId: string; role: string }> {
    const token = cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length);
    const session = await this.sessions.requireSession(token);
    return {
      organizationId: session.organizationId,
      userId: session.userId,
      role: session.role,
    };
  }

  @Post()
  async createRequest(
    @Headers("cookie") cookie: string | undefined,
    @Body() body: CreateConfirmationInput,
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.createRequest({
      ...body,
      organizationId: tenant.organizationId,
      actorId: tenant.userId,
    });
  }

  @Post(":requestId/confirm")
  async confirm(
    @Headers("cookie") cookie: string | undefined,
    @Param("requestId", new ParseUUIDPipe()) requestId: string,
    @Body() body: ConfirmationDecisionInput,
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.confirm(requestId, tenant.userId, body.action as "APPROVE" | "REJECT", body.reason);
  }

  @Get(":requestId")
  async getRequest(
    @Headers("cookie") cookie: string | undefined,
    @Param("requestId", new ParseUUIDPipe()) requestId: string,
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.getRequest(requestId);
  }

  @Get("pending")
  async listPending(@Headers("cookie") cookie: string | undefined) {
    const tenant = await this.tenant(cookie);
    return this.service.listPending(tenant.organizationId);
  }
}
