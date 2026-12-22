import { Inject, Module, type OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { PolicyEngine } from "@saas-lead/policy";
import { AuditDecisionService } from "../audit/audit-decision.service.js";
import { PrismaAuditDecisionRepository } from "../audit/prisma-audit-decision.repository.js";
import { CalendarService } from "../calendar/calendar.service.js";
import { PrismaCalendarRepository } from "../calendar/prisma-calendar.repository.js";
import { ConfirmationService } from "../approval/confirmation.service.js";
import { PrismaConfirmationStore } from "../approval/prisma-confirmation.store.js";
import { DailyReportService } from "./daily-report.service.js";
import { TasksService } from "../tasks/tasks.service.js";
import { PrismaTaskRepository } from "../tasks/prisma-task.repository.js";
import { TelephonyService, InMemoryCallRepository } from "../telephony/telephony.service.js";
import { AuthModule } from "../auth/auth.module.js";
import { JarvisController } from "./jarvis.controller.js";
import { PrismaDailyReportRepository } from "./prisma-daily-report.repository.js";

const emptyReportRepository = { opportunities: async () => [], outbounds: async () => [] };
const noOpProvider = { sendMessage: async () => ({ messageId: "local", status: "SENT" as const }) };

@Module({
  imports: [AuthModule],
  controllers: [JarvisController],
  providers: [
    PolicyEngine,
    { provide: AuditDecisionService, useFactory: (database: DatabaseClient) => new AuditDecisionService(new PrismaAuditDecisionRepository(database)), inject: ["JARVIS_DATABASE"] },
    { provide: "JARVIS_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: CalendarService, useFactory: (database: DatabaseClient) => new CalendarService(new PrismaCalendarRepository(database)), inject: ["JARVIS_DATABASE"] },
    { provide: ConfirmationService, useFactory: (database: DatabaseClient) => new ConfirmationService(new PrismaConfirmationStore(database)), inject: ["JARVIS_DATABASE"] },
    { provide: DailyReportService, useFactory: (database: DatabaseClient) => new DailyReportService(new PrismaDailyReportRepository(database)), inject: ["JARVIS_DATABASE"] },
    { provide: TasksService, useFactory: (database: DatabaseClient) => new TasksService(new PrismaTaskRepository(database)), inject: ["JARVIS_DATABASE"] },
    { provide: TelephonyService, useFactory: () => new TelephonyService(noOpProvider, new InMemoryCallRepository()) },
  ],
  exports: [PolicyEngine, AuditDecisionService, CalendarService, ConfirmationService, DailyReportService, TasksService, TelephonyService],
})
export class JarvisModule implements OnModuleDestroy {
  constructor(@Inject("JARVIS_DATABASE") private readonly database: DatabaseClient) {}
  async onModuleDestroy() { await this.database.$disconnect(); }
}
