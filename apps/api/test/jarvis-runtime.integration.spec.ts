import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { JarvisModule } from "../src/modules/jarvis/jarvis.module.js";
import { AuditDecisionService } from "../src/modules/audit/audit-decision.service.js";
import { CalendarService } from "../src/modules/calendar/calendar.service.js";
import { ConfirmationService } from "../src/modules/approval/confirmation.service.js";
import { DailyReportService } from "../src/modules/jarvis/daily-report.service.js";
import { TasksService } from "../src/modules/tasks/tasks.service.js";
import { TelephonyService } from "../src/modules/telephony/telephony.service.js";
import { PolicyEngine } from "@saas-lead/policy";
import { AuthorizationService } from "../src/modules/auth/authorization.service.js";

const jarvisDatabaseSuite = process.env.DATABASE_URL ? describe : describe.skip;

jarvisDatabaseSuite("Jarvis runtime composition", () => {
  it("loads all local services in one Nest module", async () => {
    const module = await Test.createTestingModule({ imports: [JarvisModule] })
      .overrideProvider(AuthorizationService).useValue(new AuthorizationService())
      .compile();
    expect(module.get(PolicyEngine)).toBeInstanceOf(PolicyEngine);
    expect(module.get(AuditDecisionService)).toBeInstanceOf(AuditDecisionService);
    expect(module.get(CalendarService)).toBeInstanceOf(CalendarService);
    expect(module.get(ConfirmationService)).toBeInstanceOf(ConfirmationService);
    expect(module.get(DailyReportService)).toBeInstanceOf(DailyReportService);
    expect(module.get(TasksService)).toBeInstanceOf(TasksService);
    expect(module.get(TelephonyService)).toBeInstanceOf(TelephonyService);
    await module.close();
  });
});
