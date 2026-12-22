import "reflect-metadata";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { OrganizationsModule } from "../src/modules/organizations/organizations.module.js";
import { InMemorySessionStore, SessionService } from "../src/modules/auth/session.service.js";
process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/saas_lead";

describe("tenant isolation", () => {
  const orgA = "11111111-1111-4111-8111-111111111111";
  const orgB = "22222222-2222-4222-8222-222222222222";
  let close: (() => Promise<void>) | undefined;
  afterEach(async () => close?.());
  async function createTestApp() {
    const sessions = new SessionService(new InMemorySessionStore());
    const settings = new Map<string, Record<string, unknown>>();
    const repository = { findSettings: async (_tenant: unknown, organizationId: string) => settings.get(organizationId), updateSettings: async (_tenant: unknown, organizationId: string, update: Record<string, unknown>) => { const next = { id: `settings-${organizationId}`, organizationId, version: (Number(settings.get(organizationId)?.version ?? 0) + 1), ...update }; settings.set(organizationId, next); return next; } };
    const module = await Test.createTestingModule({ imports: [OrganizationsModule] }).overrideProvider(SessionService).useValue(sessions).overrideProvider("ORGANIZATION_REPOSITORY").useValue(repository).overrideProvider("AUDIT_SERVICE").useValue({ record: async () => undefined }).compile();
    const app = module.createNestApplication(); await app.init(); close = () => app.close();
    const cookie = async (organizationId: string) => `saas_lead_session=${await sessions.create({ userId: crypto.randomUUID(), organizationId, role: "OWNER", expiresAt: new Date("2030-01-01") })}`;
    return { app, cookie };
  }
  it("reads and updates only inside the active tenant", async () => { const { app, cookie } = await createTestApp(); const tenantA = await cookie(orgA); const tenantB = await cookie(orgB); await request(app.getHttpServer()).put(`/organizations/${orgA}/settings`).set("Cookie", tenantA).send({ description: "Tenant A" }).expect(200); const own = await request(app.getHttpServer()).get(`/organizations/${orgA}/settings`).set("Cookie", tenantA).expect(200); expect(own.body).toEqual(expect.objectContaining({ description: "Tenant A" })); await request(app.getHttpServer()).get(`/organizations/${orgA}/settings`).set("Cookie", tenantB).expect(403); });
  it("ignores a foreign organizationId in an authenticated update", async () => { const { app, cookie } = await createTestApp(); const tenantA = await cookie(orgA); await request(app.getHttpServer()).put(`/organizations/${orgA}/settings`).set("Cookie", tenantA).send({ organizationId: orgB, description: "Original" }).expect(200); const result = await request(app.getHttpServer()).get(`/organizations/${orgA}/settings`).set("Cookie", tenantA).expect(200); expect(result.body.description).toBe("Original"); });
  it("requires a session for parametrized settings", async () => { const { app } = await createTestApp(); await request(app.getHttpServer()).get(`/organizations/${orgA}/settings`).expect(401); });
});
