import { Body, Controller, Delete, Get, Headers, Inject, Param, Post, Query } from "@nestjs/common";
import { SessionService, readSessionToken } from "../auth/session.service.js";
import { TasksService } from "../tasks/tasks.service.js";
import { CalendarService } from "../calendar/calendar.service.js";
import { ConfirmationService } from "../approval/confirmation.service.js";
import { AuditDecisionService } from "../audit/audit-decision.service.js";
import { DailyReportService } from "./daily-report.service.js";
import { TelephonyService } from "../telephony/telephony.service.js";

@Controller("jarvis")
export class JarvisController {
  constructor(@Inject(SessionService) private readonly sessions: SessionService, @Inject(TasksService) private readonly tasks: TasksService, @Inject(CalendarService) private readonly calendar: CalendarService, @Inject(ConfirmationService) private readonly confirmations: ConfirmationService, @Inject(AuditDecisionService) private readonly audit: AuditDecisionService, @Inject(DailyReportService) private readonly reports: DailyReportService, @Inject(TelephonyService) private readonly telephony: TelephonyService) {}
  @Post("tasks/from-opportunity") async createTask(@Headers("cookie") cookie: string | undefined, @Body() body: Record<string, unknown>) { const session = await this.session(cookie); return this.tasks.createFromOpportunity({ ...body, organizationId: session.organizationId } as never); }
  @Get("tasks") async listTasks(@Headers("cookie") cookie: string | undefined) { const session = await this.session(cookie); return this.tasks.list(session.organizationId); }
  @Post("calendar/events") async createEvent(@Headers("cookie") cookie: string | undefined, @Body() body: Record<string, unknown>) { const session = await this.session(cookie); return this.calendar.create({ ...body, organizationId: session.organizationId, startDate: new Date(String(body.startDate)), endDate: new Date(String(body.endDate)) } as never); }
  @Get("calendar/events") async listEvents(@Headers("cookie") cookie: string | undefined, @Query("from") from: string, @Query("to") to: string) { const session = await this.session(cookie); return this.calendar.list(session.organizationId, new Date(from), new Date(to)); }
  @Delete("calendar/events/:id") async deleteEvent(@Headers("cookie") cookie: string | undefined, @Param("id") id: string) { const session = await this.session(cookie); await this.calendar.delete(session.organizationId, id); return { deleted: true }; }
  @Post("confirmations") async requestConfirmation(@Headers("cookie") cookie: string | undefined, @Body() body: Record<string, unknown>) { const session = await this.session(cookie); return this.confirmations.request({ ...body, organizationId: session.organizationId, actorId: session.userId } as never); }
  @Get("confirmations") async listConfirmations(@Headers("cookie") cookie: string | undefined, @Query("status") status?: string) { const session = await this.session(cookie); return this.confirmations.list(session.organizationId, status as never); }
  @Post("confirmations/:id/decision") async decide(@Headers("cookie") cookie: string | undefined, @Param("id") id: string, @Body() body: Record<string, unknown>) { const session = await this.session(cookie); return this.confirmations.decide({ ...body, confirmationId: id, organizationId: session.organizationId, actorId: session.userId } as never); }
  @Get("audit") async listAudit(@Headers("cookie") cookie: string | undefined, @Query("actorId") actorId?: string, @Query("targetId") targetId?: string, @Query("limit") limit?: string) { const session = await this.session(cookie); const parsedLimit = limit ? Number(limit) : undefined; const filter: { actorId?: string; targetId?: string; limit?: number } = {}; if (actorId) filter.actorId = actorId; if (targetId) filter.targetId = targetId; if (Number.isFinite(parsedLimit)) filter.limit = parsedLimit as number; return this.audit.list(session.organizationId, filter); }
  @Get("report") async dailyReport(@Headers("cookie") cookie: string | undefined, @Query("date") date?: string) { const session = await this.session(cookie); const reportDate = date ? new Date(date) : new Date(); if (Number.isNaN(reportDate.getTime())) throw new Error("Report date must be valid"); return this.reports.generate(session.organizationId, reportDate); }
  @Post("calls") async createCall(@Headers("cookie") cookie: string | undefined, @Body() body: Record<string, unknown>) { const session = await this.session(cookie); return this.telephony.createCallRecord({ ...body, organizationId: session.organizationId, occurredAt: new Date(String(body.occurredAt ?? new Date().toISOString())) } as never); }
  @Get("calls") async listCalls(@Headers("cookie") cookie: string | undefined) { const session = await this.session(cookie); return this.telephony.getCallRecords(session.organizationId); }
  @Post("calls/:id/commands") async callCommand(@Headers("cookie") cookie: string | undefined, @Param("id") id: string, @Body() body: Record<string, unknown>) { const session = await this.session(cookie); return this.telephony.command(session.organizationId, id, { ...body, callId: id } as never); }
  private session(cookie?: string) { return this.sessions.requireSession(readSessionToken(cookie)); }
}
