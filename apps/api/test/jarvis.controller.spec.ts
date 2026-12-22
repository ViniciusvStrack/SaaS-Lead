import { Test } from "@nestjs/testing";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { JarvisModule } from "../src/modules/jarvis/jarvis.module.js";
import { SessionService, InMemorySessionStore } from "../src/modules/auth/session.service.js";
import { ConfirmationService } from "../src/modules/approval/confirmation.service.js";
import { DailyReportService } from "../src/modules/jarvis/daily-report.service.js";
import { TelephonyService } from "../src/modules/telephony/telephony.service.js";
import { CalendarService } from "../src/modules/calendar/calendar.service.js";

describe("Jarvis operational API", () => {
  it("derives organization and actor from the authenticated cookie", async () => {
    process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/saas_lead";
    const sessions = new SessionService(new InMemorySessionStore()); const module = await Test.createTestingModule({ imports: [JarvisModule] }).overrideProvider(SessionService).useValue(sessions).overrideProvider(ConfirmationService).useValue({ request: async (input: Record<string, unknown>) => ({ ...input, id: "confirmation-1", status: "PENDING" }) }).overrideProvider(DailyReportService).useValue({ generate: async (organizationId: string, date: Date) => ({ organizationId, date: date.toISOString().slice(0, 10), totalOpportunities: 4, newOpportunities: 2, approvedOutbounds: 1, sentOutbounds: 1, blockedOutbounds: 0, totalValue: 1250, topOpportunities: [] }) }).compile(); const app = module.createNestApplication(); await app.init(); const token = await sessions.create({ userId: "user-a", organizationId: "11111111-1111-4111-8111-111111111111", role: "OWNER", expiresAt: new Date("2030-01-01") });
    const response = await request(app.getHttpServer()).post("/jarvis/confirmations").set("Cookie", `saas_lead_session=${token}`).send({ actionType: "DELETE", targetId: "target-1", targetType: "record" }).expect(201);
    expect(response.body).toMatchObject({ organizationId: "11111111-1111-4111-8111-111111111111", actorId: "user-a", status: "PENDING" }); await app.close();
  });
  it("returns the authenticated organization's daily report", async () => {
    process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/saas_lead";
    const sessions = new SessionService(new InMemorySessionStore()); const module = await Test.createTestingModule({ imports: [JarvisModule] }).overrideProvider(SessionService).useValue(sessions).overrideProvider(DailyReportService).useValue({ generate: async (organizationId: string, date: Date) => ({ organizationId, date: date.toISOString().slice(0, 10), totalOpportunities: 4, newOpportunities: 2, approvedOutbounds: 1, sentOutbounds: 1, blockedOutbounds: 0, totalValue: 1250, topOpportunities: [] }) }).compile(); const app = module.createNestApplication(); await app.init(); const token = await sessions.create({ userId: "user-a", organizationId: "22222222-2222-4222-8222-222222222222", role: "OWNER", expiresAt: new Date("2030-01-01") });
    await request(app.getHttpServer()).get("/jarvis/report?date=2026-12-21").set("Cookie", `saas_lead_session=${token}`).expect(200).expect(({ body }) => { expect(body.organizationId).toBe("22222222-2222-4222-8222-222222222222"); expect(body.totalOpportunities).toBe(4); }); await app.close();
  });
  it("rejects an invalid daily report date", async () => {
    const sessions = new SessionService(new InMemorySessionStore()); const module = await Test.createTestingModule({ imports: [JarvisModule] }).overrideProvider(SessionService).useValue(sessions).compile(); const app = module.createNestApplication(); await app.init(); const token = await sessions.create({ userId: "user-a", organizationId: "33333333-3333-4333-8333-333333333333", role: "OWNER", expiresAt: new Date("2030-01-01") }); await request(app.getHttpServer()).get("/jarvis/report?date=nope").set("Cookie", `saas_lead_session=${token}`).expect(500); await app.close();
  });
  it("rejects operational requests without a session", async () => { const module = await Test.createTestingModule({ imports: [JarvisModule] }).compile(); const app = module.createNestApplication(); await app.init(); await request(app.getHttpServer()).get("/jarvis/audit").expect(401); await app.close(); });
  it("keeps call operations scoped to the authenticated organization", async () => { process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/saas_lead"; const sessions = new SessionService(new InMemorySessionStore()); const calls = { createCallRecord: async (input: Record<string, unknown>) => ({ id: "call-1", ...input }), getCallRecords: async (organizationId: string) => [{ id: "call-1", organizationId, status: "RINGING" }], command: async (organizationId: string, id: string, input: Record<string, unknown>) => ({ callId: id, organizationId, command: input.command, newStatus: "COMPLETED" }) }; const module = await Test.createTestingModule({ imports: [JarvisModule] }).overrideProvider(SessionService).useValue(sessions).overrideProvider(TelephonyService).useValue(calls).compile(); const app = module.createNestApplication(); await app.init(); const token = await sessions.create({ userId: "user-a", organizationId: "44444444-4444-4444-8444-444444444444", role: "OWNER", expiresAt: new Date("2030-01-01") }); await request(app.getHttpServer()).post("/jarvis/calls").set("Cookie", `saas_lead_session=${token}`).send({ phoneNumber: "+5511999999999", direction: "INBOUND", status: "RINGING" }).expect(201).expect(({ body }) => expect(body.organizationId).toBe("44444444-4444-4444-8444-444444444444")); await request(app.getHttpServer()).post("/jarvis/calls/call-1/commands").set("Cookie", `saas_lead_session=${token}`).send({ command: "HANGUP", confirmationId: "confirmation-1" }).expect(201).expect(({ body }) => expect(body.newStatus).toBe("COMPLETED")); await app.close(); });
  it("blocks AGENT and permits OWNER for every critical JARVIS mutation", async () => {
    const sessions = new SessionService(new InMemorySessionStore());
    const calendar = { create: async (input: Record<string, unknown>) => ({ id: "event-1", ...input }), delete: async () => undefined };
    const confirmations = { request: async (input: Record<string, unknown>) => ({ id: "confirmation-1", ...input }), decide: async (input: Record<string, unknown>) => ({ id: input.confirmationId, ...input }) };
    const telephony = { createCallRecord: async (input: Record<string, unknown>) => ({ id: "call-1", ...input }), command: async (organizationId: string, id: string, input: Record<string, unknown>) => ({ callId: id, organizationId, ...input }) };
    const module = await Test.createTestingModule({ imports: [JarvisModule] })
      .overrideProvider(SessionService).useValue(sessions)
      .overrideProvider(CalendarService).useValue(calendar)
      .overrideProvider(ConfirmationService).useValue(confirmations)
      .overrideProvider(TelephonyService).useValue(telephony)
      .compile();
    const app = module.createNestApplication(); await app.init();
    const organizationId = "55555555-5555-4555-8555-555555555555";
    const agentToken = await sessions.create({ userId: "agent-1", organizationId, role: "AGENT", expiresAt: new Date("2030-01-01") });
    const ownerToken = await sessions.create({ userId: "owner-1", organizationId, role: "OWNER", expiresAt: new Date("2030-01-01") });
    const mutations = [
      ["post", "/jarvis/calendar/events", { title: "Call", startDate: "2026-12-22T10:00:00.000Z", endDate: "2026-12-22T11:00:00.000Z" }],
      ["delete", "/jarvis/calendar/events/event-1", undefined],
      ["post", "/jarvis/confirmations", { actionType: "DELETE", targetId: "target-1", targetType: "record" }],
      ["post", "/jarvis/confirmations/confirmation-1/decision", { decision: "REJECT" }],
      ["post", "/jarvis/calls", { phoneNumber: "+5511999999999", direction: "INBOUND", status: "RINGING" }],
      ["post", "/jarvis/calls/call-1/commands", { command: "HANGUP" }],
    ] as const;
    for (const [method, path, body] of mutations) {
      const agentRequest = request(app.getHttpServer())[method](path).set("Cookie", `saas_lead_session=${agentToken}`);
      if (body) agentRequest.send(body);
      await agentRequest.expect(403);
      const ownerRequest = request(app.getHttpServer())[method](path).set("Cookie", `saas_lead_session=${ownerToken}`);
      if (body) ownerRequest.send(body);
      await ownerRequest.expect(method === "delete" ? 200 : 201);
    }
    await app.close();
  });
});
