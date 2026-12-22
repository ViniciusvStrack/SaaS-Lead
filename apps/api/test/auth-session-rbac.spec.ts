import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";

import { AuthController } from "../src/modules/auth/auth.controller.js";
import { SessionService, InMemorySessionStore, buildSessionCookie, readSessionToken } from "../src/modules/auth/session.service.js";
import { OrganizationsController } from "../src/modules/organizations/organizations.controller.js";

const session = {
  userId: "user-a",
  organizationId: "org-a",
  role: "OWNER" as const,
  expiresAt: new Date("2026-12-01T00:00:00Z"),
};

describe("authenticated session contract", () => {
  it("parses only the named cookie, including encoded values", () => {
    expect(readSessionToken("x=1; saas_lead_session=opaque%2Btoken; y=2")).toBe("opaque+token");
    expect(readSessionToken("saas_lead_sessions=wrong")).toBeUndefined();
    expect(readSessionToken("saas_lead_session=%ZZ")).toBeUndefined();
    expect(readSessionToken("saas_lead_session=first; saas_lead_session=second")).toBeUndefined();
    expect(readSessionToken("saas_lead_sessions=wrong; other=value")).toBeUndefined();
  });

  it("builds an HttpOnly cookie without exposing the raw token", () => {
    const cookie = buildSessionCookie("opaque+token", false);
    expect(cookie).toContain("saas_lead_session=opaque%2Btoken");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).not.toContain("Secure");
  });

  it("revalidates membership and refreshes a changed role", async () => {
    const sessions = new SessionService(new InMemorySessionStore(), () => new Date("2026-11-24T00:00:00Z"), {
      validate: async (current) => ({ ...current, role: "ADMIN" }),
    });
    const token = await sessions.create(session);
    await expect(sessions.requireSession(token)).resolves.toMatchObject({ role: "ADMIN" });
  });

  it("revokes a session on logout", async () => {
    const sessions = new SessionService(new InMemorySessionStore(), () => new Date("2026-11-24T00:00:00Z"));
    const token = await sessions.create(session);
    await sessions.revoke(token);
    await expect(sessions.requireSession(token)).rejects.toThrow("Authentication required");
  });
  it("rejects an expired session and removes it from the store", async () => {
    const store = new InMemorySessionStore();
    const sessions = new SessionService(store, () => new Date("2026-11-24T00:00:00Z"));
    const token = "expired-token";
    await store.save({ ...session, expiresAt: new Date("2026-11-23T23:59:59Z"), tokenHash: (await import("../src/modules/auth/session.service.js")).hashOpaqueToken(token) });
    await expect(sessions.requireSession(token)).rejects.toThrow("Authentication required");
    await expect(store.findByHash((await import("../src/modules/auth/session.service.js")).hashOpaqueToken(token))).resolves.toBeUndefined();
  });
  it("rejects session creation with already expired claims", async () => {
    const sessions = new SessionService(new InMemorySessionStore(), () => new Date("2026-11-24T00:00:00Z"));
    await expect(sessions.create({ ...session, expiresAt: new Date("2026-11-23T00:00:00Z") })).rejects.toThrow("Invalid session claims");
  });
  it("returns the session from the HttpOnly cookie", async () => {
    const sessions = new SessionService(new InMemorySessionStore(), () => new Date("2026-11-24T00:00:00Z"));
    const token = await sessions.create(session);
    const controller = new AuthController({} as never, sessions);

    await expect(controller.getSession(`other=value; saas_lead_session=${token}`)).resolves.toEqual(session);
  });

  it("rejects missing session instead of accepting identity headers", async () => {
    const sessions = new SessionService(new InMemorySessionStore());
    const controller = new AuthController({} as never, sessions);

    await expect(controller.getSession("x-organization-id=org-a; x-user-id=user-a; x-role=OWNER")).rejects.toThrow(
      new UnauthorizedException("Authentication required"),
    );
  });
  it("does not expose the session token in the verify response", async () => {
    const controller = new AuthController({ verify: vi.fn().mockResolvedValue({ sessionToken: "secret-token", expiresAt: session.expiresAt }) } as never, {} as never);
    const response = { setHeader: vi.fn() };
    await expect(controller.verify({ token: "verification" }, response)).resolves.toEqual({ expiresAt: session.expiresAt });
    expect(response.setHeader).toHaveBeenCalled();
  });
  it("requires a valid live session before logout", async () => {
    const sessions = new SessionService(new InMemorySessionStore());
    const controller = new AuthController({} as never, sessions);
    const response = { setHeader: vi.fn() };
    await expect(controller.logout("saas_lead_session=%ZZ", response)).rejects.toThrow("Authentication required");
    await expect(controller.logout(undefined, response)).rejects.toThrow("Authentication required");
    expect(response.setHeader).not.toHaveBeenCalled();
  });
  it("invalidates the session when membership is suspended", async () => {
    const store = new InMemorySessionStore();
    const sessions = new SessionService(store, () => new Date("2026-11-24T00:00:00Z"), {
      validate: async () => undefined,
    });
    const token = await sessions.create(session);
    await expect(sessions.requireSession(token)).rejects.toThrow("Authentication required");
    await expect(sessions.requireSession(token)).rejects.toThrow("Authentication required");
  });
});

describe("organization tenant boundary", () => {
  function createController() {
    const organizations = { getSettings: vi.fn(), updateSettings: vi.fn() };
    const sessions = { requireSession: vi.fn().mockResolvedValue(session) };
    const authorization = { require: vi.fn() };
    return { controller: new OrganizationsController(organizations as never, sessions as never, authorization as never), organizations, sessions, authorization };
  }

  it("does not accept forged identity headers for a parametrized read", async () => {
    const { controller, organizations, sessions } = createController();

    await expect(controller.getSettings("org-a", "saas_lead_session=valid")).resolves.toBeUndefined();
    expect(sessions.requireSession).toHaveBeenCalledWith("valid");
    expect(organizations.getSettings).toHaveBeenCalledWith(
      { organizationId: "org-a", userId: "user-a", role: "OWNER" },
      "org-a",
    );
  });

  it("rejects a session from another organization", async () => {
    const { controller, organizations, sessions } = createController();
    sessions.requireSession.mockResolvedValue({ ...session, organizationId: "org-b" });

    await expect(controller.getSettings("org-a", "saas_lead_session=valid")).rejects.toThrow(
      new ForbiddenException("Organization access denied"),
    );
    expect(organizations.getSettings).not.toHaveBeenCalled();
  });

  it("requires a real session cookie for current settings", async () => {
    const { controller, organizations, sessions } = createController();
    sessions.requireSession.mockRejectedValue(new UnauthorizedException("Authentication required"));

    await expect(controller.getCurrentSettings()).rejects.toThrow("Authentication required");
    expect(sessions.requireSession).toHaveBeenCalledWith(undefined);
    expect(organizations.getSettings).not.toHaveBeenCalled();
  });

  it("uses the authenticated tenant instead of an organizationId supplied in the body", async () => {
    const { controller, organizations, sessions } = createController();

    await controller.updateSettings(
      "org-a",
      { organizationId: "org-b", description: "safe update" },
      "saas_lead_session=valid",
    );

    expect(sessions.requireSession).toHaveBeenCalledWith("valid");
    expect(organizations.updateSettings).toHaveBeenCalledWith(
      { organizationId: "org-a", userId: "user-a", role: "OWNER" },
      "org-a",
      { description: "safe update" },
    );
  });
});
