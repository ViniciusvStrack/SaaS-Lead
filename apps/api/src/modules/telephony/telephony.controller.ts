import {
  Body,
  Controller,
  Headers,
  Inject,
  Post,
  Query,
  UnauthorizedException,
} from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import { SessionService } from "../auth/session.service.js";
import { TelephonyService } from "./telephony.service.js";
import type { SendMessageInput } from "./telephony.service.js";

@Controller("telephony")
export class TelephonyController {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject("TELEPHONY_DATABASE") private readonly database: DatabaseClient,
    @Inject(TelephonyService) private readonly service: TelephonyService,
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

  @Post("send")
  async sendMessage(
    @Headers("cookie") cookie: string | undefined,
    @Body() body: SendMessageInput,
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.sendMessage({
      ...body,
      organizationId: tenant.organizationId,
    });
  }

  @Get("calls")
  async listCalls(
    @Headers("cookie") cookie: string | undefined,
    @Query("limit") limit?: string,
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.getCallRecords(tenant.organizationId, limit ? parseInt(limit, 10) : 50);
  }
}
