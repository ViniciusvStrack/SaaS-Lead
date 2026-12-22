import { Module } from "@nestjs/common";
import { PolicyEngine } from "@saas-lead/policy";
import { AuditDecisionService, InMemoryAuditDecisionRepository } from "../audit/audit-decision.service.js";
import { CalendarService, InMemoryCalendarRepository } from "../calendar/calendar.service.js";
import { ConfirmationService, InMemoryConfirmationStore } from "../approval/confirmation.service.js";
import { DailyReportService } from "./daily-report.service.js";
import { TasksService } from "../tasks/tasks.service.js";
import { TelephonyService, InMemoryCallRepository } from "../telephony/telephony.service.js";

const emptyReportRepository = { opportunities: async () => [], outbounds: async () => [] };
const noOpProvider = { sendMessage: async () => ({ messageId: "local", status: "SENT" as const }) };

@Module({
  providers: [
    PolicyEngine,
    { provide: AuditDecisionService, useFactory: () => new AuditDecisionService(new InMemoryAuditDecisionRepository()) },
    { provide: CalendarService, useFactory: () => new CalendarService(new InMemoryCalendarRepository()) },
    { provide: ConfirmationService, useFactory: () => new ConfirmationService(new InMemoryConfirmationStore()) },
    { provide: DailyReportService, useFactory: () => new DailyReportService(emptyReportRepository) },
    { provide: TasksService, useFactory: () => new TasksService({ findByOpportunity: async () => undefined, create: async (task) => ({ id: crypto.randomUUID(), ...task }) }) },
    { provide: TelephonyService, useFactory: () => new TelephonyService(noOpProvider, new InMemoryCallRepository()) },
  ],
  exports: [PolicyEngine, AuditDecisionService, CalendarService, ConfirmationService, DailyReportService, TasksService, TelephonyService],
})
export class JarvisModule {}
