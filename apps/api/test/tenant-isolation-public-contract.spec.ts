import "reflect-metadata";

import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SessionService } from "../src/modules/auth/session.service.js";
import { AuthorizationService } from "../src/modules/auth/authorization.service.js";
import { OrganizationsController } from "../src/modules/organizations/organizations.controller.js";

describe("public tenant-isolation contract", () => {
  const session = {
    userId: "user-a",
    organizationId: "org-a",
    role: "OWNER" as const,
    expiresAt: new Date(Date.now() + 60_000),
  };
  const requireSession = vi.fn(async () => session);
  const organizations = {
    getSettings: vi.fn(async (_tenant: unknown, organizationId: string) => ({ organizationId })),
    updateSettings: vi.fn(async (_tenant: unknown, organizationId: string) => ({ organizationId })),
  };
  let app: { close(): Promise<void> } | undefined;

  afterEach(async () => {
    await app?.close();
    app = undefined;
    requireSession.mockClear();
    organizations.getSettings.mockClear();
    organizations.updateSettings.mockClear();
  });

  async function createApp() {
    Reflect.defineMetadata("design:paramtypes", [Object, SessionService, AuthorizationService], OrganizationsController);
    const module = await Test.createTestingModule({
      controllers: [OrganizationsController],
      providers: [
        { provide: "ORGANIZATIONS_SERVICE", useValue: organizations },
        { provide: SessionService, useValue: { requireSession } },
        { provide: AuthorizationService, useValue: new AuthorizationService() },
      ],
    }).compile();
    const nestApp = module.createNestApplication();
    await nestApp.init();
    app = nestApp;
    return nestApp;
  }

  const forgedIdentityHeaders = {
    "x-organization-id": "org-forged",
    "x-user-id": "user-forged",
    "x-role": "OWNER",
  };
  const sessionCookie = "saas_lead_session=opaque-session";

  it("derives current settings identity from the session, ignoring forged headers", async () => {
    const nestApp = await createApp();

    const response = await request(nestApp.getHttpServer())
      .get("/organizations/current/settings")
      .set("Cookie", sessionCookie)
      .set(forgedIdentityHeaders)
      .expect(200);

    expect(response.body).toEqual({ organizationId: "org-a" });
    expect(organizations.getSettings).toHaveBeenCalledWith(
      expect.objectContaining({ organizationId: "org-a", userId: "user-a" }),
      "org-a",
    );
  });

  it("rejects a parametrized read when the route tenant differs from the session", async () => {
    const nestApp = await createApp();

    await request(nestApp.getHttpServer())
      .get("/organizations/org-b/settings")
      .set("Cookie", sessionCookie)
      .set(forgedIdentityHeaders)
      .expect(403, { statusCode: 403, message: "Organization access denied", error: "Forbidden" });

    expect(organizations.getSettings).not.toHaveBeenCalled();
  });

  it("does not let forged headers redirect a current-settings update", async () => {
    const nestApp = await createApp();

    const response = await request(nestApp.getHttpServer())
      .put("/organizations/current/settings")
      .set("Cookie", sessionCookie)
      .set(forgedIdentityHeaders)
      .send({ organizationId: "org-forged", description: "ignored identity" })
      .expect(200);

    expect(response.body).toEqual({ organizationId: "org-a" });
    expect(organizations.updateSettings).toHaveBeenCalledWith(
      expect.objectContaining({ organizationId: "org-a", userId: "user-a" }),
      "org-a",
      expect.not.objectContaining({ organizationId: "org-forged" }),
    );
  });

  it("rejects a parametrized update when the route tenant differs from the session", async () => {
    const nestApp = await createApp();

    await request(nestApp.getHttpServer())
      .put("/organizations/org-b/settings")
      .set("Cookie", sessionCookie)
      .send({ description: "must not cross tenant" })
      .expect(403, { statusCode: 403, message: "Organization access denied", error: "Forbidden" });

    expect(organizations.updateSettings).not.toHaveBeenCalled();
  });
});
