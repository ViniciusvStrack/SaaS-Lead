import { Test } from "@nestjs/testing";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { JarvisModule } from "../src/modules/jarvis/jarvis.module.js";
import { SessionService, InMemorySessionStore } from "../src/modules/auth/session.service.js";
import { ConfirmationService } from "../src/modules/approval/confirmation.service.js";

describe("Jarvis operational API", () => {
  it("derives organization and actor from the authenticated cookie", async () => {
    process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/saas_lead";
    const sessions = new SessionService(new InMemorySessionStore()); const module = await Test.createTestingModule({ imports: [JarvisModule] }).overrideProvider(SessionService).useValue(sessions).overrideProvider(ConfirmationService).useValue({ request: async (input: Record<string, unknown>) => ({ ...input, id: "confirmation-1", status: "PENDING" }) }).compile(); const app = module.createNestApplication(); await app.init(); const token = await sessions.create({ userId: "user-a", organizationId: "11111111-1111-4111-8111-111111111111", role: "OWNER", expiresAt: new Date("2030-01-01") });
    const response = await request(app.getHttpServer()).post("/jarvis/confirmations").set("Cookie", `saas_lead_session=${token}`).send({ actionType: "DELETE", targetId: "target-1", targetType: "record" }).expect(201);
    expect(response.body).toMatchObject({ organizationId: "11111111-1111-4111-8111-111111111111", actorId: "user-a", status: "PENDING" }); await app.close();
  });
  it("rejects operational requests without a session", async () => { const module = await Test.createTestingModule({ imports: [JarvisModule] }).compile(); const app = module.createNestApplication(); await app.init(); await request(app.getHttpServer()).get("/jarvis/audit").expect(401); await app.close(); });
});
