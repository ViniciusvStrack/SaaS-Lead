import "reflect-metadata";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { BusinessSettingsModule } from "../src/modules/business-settings/business-settings.module.js";
import { InMemorySessionStore, SessionService } from "../src/modules/auth/session.service.js";
process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/saas_lead";

describe("business settings", () => {
  let close: (() => Promise<void>) | undefined;
  afterEach(async () => close?.());
  async function app() {
    const sessions = new SessionService(new InMemorySessionStore());
    const module = await Test.createTestingModule({ imports: [BusinessSettingsModule] }).overrideProvider(SessionService).useValue(sessions).compile();
    const instance = module.createNestApplication(); await instance.init(); close = () => instance.close();
    const cookie = async (role: "OWNER" | "ADMIN" | "AGENT" = "OWNER") => `saas_lead_session=${await sessions.create({ userId: `${role.toLowerCase()}-a`, organizationId: "org-a", role, expiresAt: new Date("2030-01-01") })}`;
    return { instance, cookie };
  }
  it("returns safe defaults when settings are empty", async () => { const { instance, cookie } = await app(); const response = await request(instance.getHttpServer()).get("/business-settings").set("Cookie", await cookie()).expect(200); expect(response.body).toMatchObject({ version: 0, timezone: "America/Sao_Paulo" }); });
  it("versions business hours and timezone", async () => { const { instance, cookie } = await app(); const response = await request(instance.getHttpServer()).put("/business-settings").set("Cookie", await cookie()).send({ description: "Atendimento comercial", tone: "consultivo", timezone: "America/Recife", businessHours: [{ day: "MONDAY", opensAt: "09:00", closesAt: "18:00" }], allowDiscounts: false }).expect(200); expect(response.body).toMatchObject({ version: 1, timezone: "America/Recife", allowDiscounts: false }); });
  it("allows admins but rejects agents", async () => { const { instance, cookie } = await app(); await request(instance.getHttpServer()).put("/business-settings").set("Cookie", await cookie("ADMIN")).send({ tone: "direto" }).expect(200); await request(instance.getHttpServer()).put("/business-settings").set("Cookie", await cookie("AGENT")).send({ tone: "informal" }).expect(403); });
});
