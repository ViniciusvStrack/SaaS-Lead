import { Test } from "@nestjs/testing";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { JarvisModule } from "../src/modules/jarvis/jarvis.module.js";
import { SessionService, InMemorySessionStore } from "../src/modules/auth/session.service.js";
import { ConfirmationService } from "../src/modules/approval/confirmation.service.js";
import { DailyReportService } from "../src/modules/jarvis/daily-report.service.js";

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
});
