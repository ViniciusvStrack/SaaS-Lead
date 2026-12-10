import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Inject,
  ParseUUIDPipe,
  Post,
  Query,
  UnauthorizedException,
} from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import { SessionService } from "../auth/session.service.js";
import { CalendarService } from "./calendar.service.js";
import type { CalendarEventInput } from "./calendar.service.js";

@Controller("calendar")
export class CalendarController {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject("CALENDAR_DATABASE") private readonly database: DatabaseClient,
    @Inject(CalendarService) private readonly service: CalendarService,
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
  async createEvent(
    @Headers("cookie") cookie: string | undefined,
    @Body() body: CalendarEventInput,
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.createEvent({
      ...body,
      organizationId: tenant.organizationId,
    });
  }

  @Get()
  async listEvents(
    @Headers("cookie") cookie: string | undefined,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    const tenant = await this.tenant(cookie);
    return this.service.listByOrganization(
      tenant.organizationId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Delete(":id")
  async deleteEvent(
    @Headers("cookie") cookie: string | undefined,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    const tenant = await this.tenant(cookie);
    await this.service.deleteEvent(id, tenant.organizationId);
    return { deleted: true };
  }
}

import { Param } from "@nestjs/common";
