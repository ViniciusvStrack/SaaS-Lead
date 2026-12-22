import { BadRequestException, ForbiddenException, HttpException, UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";

import { AuthController } from "../src/modules/auth/auth.controller.js";
import { HealthController } from "../src/health.controller.js";
import { OrganizationsController } from "../src/modules/organizations/organizations.controller.js";
import { PrivacyController } from "../src/modules/privacy/privacy.controller.js";

const session = {
  userId: "user-a",
  organizationId: "org-a",
  role: "OWNER" as const,
  expiresAt: new Date("2026-12-01T00:00:00Z"),
};

describe("public API contracts: status codes and safe payloads", () => {
  it("keeps liveness as a 200-safe payload and readiness as 503 when unavailable", async () => {
    const health = new HealthController({ check: vi.fn().mockResolvedValue({
      status: "not_ready",
      ready: false,
      correlationId: "corr-contract",
      dependencies: { database: false, redis: true },
      latencyMs: { database: 1, redis: 1 },
    }) } as never);

    expect(health.health()).toEqual({ status: "ok" });
    await expect(health.ready("corr-contract")).rejects.toSatisfy((error: unknown) => {
      return error instanceof HttpException
        && error.getStatus() === 503
        && !JSON.stringify(error).includes("DATABASE_URL");
    });
  });

  it("returns only expiry from verify and emits the session cookie", async () => {
    const auth = new AuthController(
      { verify: vi.fn().mockResolvedValue({ sessionToken: "raw-secret", expiresAt: session.expiresAt }) } as never,
      {} as never,
    );
    const response = { setHeader: vi.fn() };

    await expect(auth.verify({ token: "verification-token" }, response)).resolves.toEqual({ expiresAt: session.expiresAt });
    expect(response.setHeader).toHaveBeenCalledWith("Set-Cookie", expect.stringContaining("HttpOnly"));
    const cookie = response.setHeader.mock.calls[0]?.[1] as string;
    expect(cookie).toContain("saas_lead_session=");
    expect(cookie).toContain("HttpOnly");
  });

  it("maps missing session to unauthorized and never accepts identity headers", async () => {
    const sessions = { requireSession: vi.fn().mockRejectedValue(new UnauthorizedException("Authentication required")) };
    const auth = new AuthController({} as never, sessions as never);

    await expect(auth.getSession("x-user-id=user-a; x-organization-id=org-a")).rejects.toMatchObject({ status: 401 });
    expect(sessions.requireSession).toHaveBeenCalledWith(undefined);
  });

  it("keeps privacy operations tenant-scoped and rejects unauthenticated access", async () => {
    const privacy = { exportSubject: vi.fn().mockResolvedValue({ subjectId: "subject-a", organizationId: "org-a" }) };
    const authenticated = new PrivacyController(
      { requireSession: vi.fn().mockResolvedValue(session) } as never,
      privacy as never,
    );

    await expect(authenticated.export("saas_lead_session=opaque", "subject-a")).resolves.toEqual({
      subjectId: "subject-a",
      organizationId: "org-a",
    });
    expect(privacy.exportSubject).toHaveBeenCalledWith({ organizationId: "org-a", userId: "user-a", role: "OWNER" }, "subject-a");

    const unauthenticated = new PrivacyController(
      { requireSession: vi.fn().mockRejectedValue(new UnauthorizedException("Authentication required")) } as never,
      privacy as never,
    );
    await expect(unauthenticated.export(undefined, "subject-a")).rejects.toMatchObject({ status: 401 });
    expect(privacy.exportSubject).toHaveBeenCalledTimes(1);
  });

  it("rejects cross-tenant organization access with 403 before repository access", async () => {
    const organizations = { getSettings: vi.fn(), updateSettings: vi.fn() };
    const controller = new OrganizationsController(
      organizations as never,
      { requireSession: vi.fn().mockResolvedValue({ ...session, organizationId: "org-b" }) } as never,
      { require: vi.fn() } as never,
    );

    await expect(controller.getSettings("org-a", "saas_lead_session=opaque")).rejects.toEqual(
      new ForbiddenException("Organization access denied"),
    );
    expect(organizations.getSettings).not.toHaveBeenCalled();
  });

  it("rejects invalid organization updates with 400 and does not persist them", async () => {
    const organizations = { getSettings: vi.fn(), updateSettings: vi.fn() };
    const controller = new OrganizationsController(
      organizations as never,
      { requireSession: vi.fn().mockResolvedValue(session) } as never,
      { require: vi.fn() } as never,
    );

    await expect(controller.updateSettings("org-a", { timezone: "not-a-timezone" }, "saas_lead_session=opaque"))
      .rejects.toEqual(new BadRequestException("Invalid timezone"));
    expect(organizations.updateSettings).not.toHaveBeenCalled();
  });
});
