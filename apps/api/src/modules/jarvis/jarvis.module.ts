import { Inject, Module, type OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { PolicyEngine } from "@saas-lead/policy";
import { AuditDecisionService, InMemoryAuditDecisionRepository } from "../audit/audit-decision.service.js";
import { CalendarService } from "../calendar/calendar.service.js";
import { PrismaCalendarRepository } from "../calendar/prisma-calendar.repository.js";
import { ConfirmationService, InMemoryConfirmationStore } from "../approval/confirmation.service.js";
import { DailyReportService } from "./daily-report.service.js";
import { TasksService } from "../tasks/tasks.service.js";
import { PrismaTaskRepository } from "../tasks/prisma-task.repository.js";
import { TelephonyService, InMemoryCallRepository } from "../telephony/telephony.service.js";

const emptyReportRepository = { opportunities: async () => [], outbounds: async () => [] };
const noOpProvider = { sendMessage: async () => ({ messageId: "local", status: "SENT" as const }) };

@Module({
  providers: [
    PolicyEngine,
    { provide: AuditDecisionService, useFactory: () => new AuditDecisionService(new InMemoryAuditDecisionRepository()) },
    { provide: "JARVIS_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: CalendarService, useFactory: (database: DatabaseClient) => new CalendarService(new PrismaCalendarRepository(database)), inject: ["JARVIS_DATABASE"] },
    { provide: ConfirmationService, useFactory: () => new ConfirmationService(new InMemoryConfirmationStore()) },
    { provide: DailyReportService, useFactory: () => new DailyReportService(emptyReportRepository) },
    { provide: TasksService, useFactory: (database: DatabaseClient) => new TasksService(new PrismaTaskRepository(database)), inject: ["JARVIS_DATABASE"] },
    { provide: TelephonyService, useFactory: () => new TelephonyService(noOpProvider, new InMemoryCallRepository()) },
  ],
  exports: [PolicyEngine, AuditDecisionService, CalendarService, ConfirmationService, DailyReportService, TasksService, TelephonyService],
})
export class JarvisModule implements OnModuleDestroy {
  constructor(@Inject("JARVIS_DATABASE") private readonly database: DatabaseClient) {}
  async onModuleDestroy() { await this.database.$disconnect(); }
}
