import { Test } from "@nestjs/testing";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { JarvisModule } from "../src/modules/jarvis/jarvis.module.js";
import { SessionService, InMemorySessionStore } from "../src/modules/auth/session.service.js";
import { TasksService } from "../src/modules/tasks/tasks.service.js";
import { CalendarService } from "../src/modules/calendar/calendar.service.js";
import { ConfirmationService } from "../src/modules/approval/confirmation.service.js";
import { AuditDecisionService } from "../src/modules/audit/audit-decision.service.js";
import { DailyReportService } from "../src/modules/jarvis/daily-report.service.js";
import { TelephonyService } from "../src/modules/telephony/telephony.service.js";
import { AuthorizationService } from "../src/modules/auth/authorization.service.js";

const organizationId = "66666666-6666-4666-8666-666666666666";
const eventBody = { title: "Reunião", startDate: "2026-12-22T10:00:00.000Z", endDate: "2026-12-22T11:00:00.000Z" };
const validSessionExpiry = new Date("2026-12-31T23:59:59.000Z");

describe("JARVIS read/write authorization policy", () => {
  async function application() {
    process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/saas_lead";
    const sessions = new SessionService(new InMemorySessionStore());
    const module = await Test.createTestingModule({ imports: [JarvisModule] })
      .overrideProvider(SessionService).useValue(sessions)
      .overrideProvider(AuthorizationService).useValue(new AuthorizationService())
      .overrideProvider(TasksService).useValue({ createFromOpportunity: async (input: Record<string, unknown>) => ({ id: "task-1", ...input }), list: async () => [] })
      .overrideProvider(CalendarService).useValue({ create: async (input: Record<string, unknown>) => ({ id: "event-1", ...input }), list: async () => [], delete: async () => undefined })
      .overrideProvider(ConfirmationService).useValue({ request: async (input: Record<string, unknown>) => ({ id: "confirmation-1", ...input }), list: async () => [], decide: async (input: Record<string, unknown>) => ({ id: input.confirmationId, ...input }) })
      .overrideProvider(AuditDecisionService).useValue({ list: async () => [] })
      .overrideProvider(DailyReportService).useValue({ generate: async () => ({ organizationId, totalOpportunities: 0 }) })
      .overrideProvider(TelephonyService).useValue({ createCallRecord: async (input: Record<string, unknown>) => ({ id: "call-1", ...input }), getCallRecords: async () => [], command: async (organization: string, id: string, input: Record<string, unknown>) => ({ id, organizationId: organization, ...input }) })
      .compile();
    const app = module.createNestApplication();
    await app.init();
    return { app, sessions };
  }

  it("allows all reads for AGENT, ADMIN and OWNER", async () => {
    const { app, sessions } = await application();
    for (const role of ["AGENT", "ADMIN", "OWNER"] as const) {
      const token = await sessions.create({ userId: role.toLowerCase(), organizationId, role, expiresAt: validSessionExpiry });
      const cookie = `saas_lead_session=${token}`;
      await request(app.getHttpServer()).get("/jarvis/tasks").set("Cookie", cookie).expect(200);
      await request(app.getHttpServer()).get("/jarvis/calendar/events?from=2026-12-22T00:00:00.000Z&to=2026-12-23T00:00:00.000Z").set("Cookie", cookie).expect(200);
      await request(app.getHttpServer()).get("/jarvis/confirmations").set("Cookie", cookie).expect(200);
      await request(app.getHttpServer()).get("/jarvis/audit").set("Cookie", cookie).expect(200);
      await request(app.getHttpServer()).get("/jarvis/report?date=2026-12-22").set("Cookie", cookie).expect(200);
      await request(app.getHttpServer()).get("/jarvis/calls").set("Cookie", cookie).expect(200);
    }
    await app.close();
  });

  it("requires jarvis.operate for every mutation and permits ADMIN/OWNER", async () => {
    const { app, sessions } = await application();
    const mutations = [
      ["post", "/jarvis/tasks/from-opportunity", { title: "Lead", priority: "HIGH", opportunityId: "opp-1", contactId: "contact-1", suggestionContent: "Retornar" }],
      ["post", "/jarvis/calendar/events", eventBody],
      ["delete", "/jarvis/calendar/events/event-1", undefined],
      ["post", "/jarvis/confirmations", { actionType: "DELETE", targetId: "target-1", targetType: "record" }],
      ["post", "/jarvis/confirmations/confirmation-1/decision", { decision: "REJECT" }],
      ["post", "/jarvis/calls", { phoneNumber: "+5511999999999", direction: "INBOUND", status: "RINGING" }],
      ["post", "/jarvis/calls/call-1/commands", { command: "HANGUP" }],
    ] as const;
    for (const role of ["AGENT", "ADMIN", "OWNER"] as const) {
      const token = await sessions.create({ userId: `${role.toLowerCase()}-write`, organizationId, role, expiresAt: validSessionExpiry });
      for (const [method, path, body] of mutations) {
        const call = request(app.getHttpServer())[method](path).set("Cookie", `saas_lead_session=${token}`);
        if (body) call.send(body);
        await call.expect(role === "AGENT" ? 403 : method === "delete" ? 200 : 201);
      }
    }
    await app.close();
  });
});
