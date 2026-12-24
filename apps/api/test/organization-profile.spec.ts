import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";

import { OrganizationsController } from "../src/modules/organizations/organizations.controller.js";
import type { BusinessSettingsUpdate } from "../src/modules/organizations/organization.repository.js";
import { AuthorizationService } from "../src/modules/auth/authorization.service.js";

const session = {
  userId: "user-a",
  organizationId: "org-a",
  role: "OWNER" as const,
  expiresAt: new Date("2026-12-01T00:00:00Z"),
};

function createController(role: "OWNER" | "ADMIN" | "AGENT" = "OWNER", organizationId = "org-a") {
  const organizations = {
    getSettings: vi.fn(),
    updateSettings: vi.fn(),
  };
  const sessions = {
    requireSession: vi.fn().mockResolvedValue({ ...session, role, organizationId }),
  };
  const authorization = new AuthorizationService();

  return {
    controller: new OrganizationsController(organizations as never, sessions as never, authorization),
    organizations,
    sessions,
  };
}

describe("OrganizationsController current profile", () => {
  it("rejects a request without a session before reading organization settings", async () => {
    const { controller, organizations, sessions } = createController();
    sessions.requireSession.mockRejectedValue(new UnauthorizedException("Authentication required"));

    await expect(controller.getCurrentSettings(undefined)).rejects.toThrow("Authentication required");

    expect(sessions.requireSession).toHaveBeenCalledWith(undefined);
    expect(organizations.getSettings).not.toHaveBeenCalled();
  });

  it("loads the current profile using the organization from the authenticated session", async () => {
    const { controller, organizations, sessions } = createController();
    const profile = { organizationId: "org-a", name: "Empresa A", timezone: "America/Sao_Paulo", version: 1 };
    organizations.getSettings.mockResolvedValue(profile);

    await expect(controller.getCurrentSettings("theme=dark; saas_lead_session=session-token")).resolves.toEqual(profile);

    expect(sessions.requireSession).toHaveBeenCalledWith("session-token");
    expect(organizations.getSettings).toHaveBeenCalledWith(
      { organizationId: "org-a", userId: "user-a", role: "OWNER" },
      "org-a",
    );
  });

  it("updates name, timezone, business hours and discount permission", async () => {
    const { controller, organizations } = createController();
    const update: BusinessSettingsUpdate = {
      name: "Empresa A",
      timezone: "America/Sao_Paulo",
      businessHours: [{ day: "MONDAY", opensAt: "09:00", closesAt: "18:00" }],
      allowDiscounts: true,
    };
    const saved = { organizationId: "org-a", ...update, version: 2 };
    organizations.updateSettings.mockResolvedValue(saved);

    await expect(controller.updateCurrentSettings(update, "saas_lead_session=session-token")).resolves.toEqual(saved);

    expect(organizations.updateSettings).toHaveBeenCalledWith(
      { organizationId: "org-a", userId: "user-a", role: "OWNER" },
      "org-a",
      update,
    );
  });

  it("does not allow the request body to change the authenticated organization", async () => {
    const { controller, organizations } = createController();
    const update = {
      organizationId: "org-b",
      name: "Tentativa de acesso cruzado",
      timezone: "America/Recife",
      businessHours: [{ day: "TUESDAY", opensAt: "10:00", closesAt: "17:00" }],
      allowDiscounts: false,
    } as BusinessSettingsUpdate & { organizationId: string };
    organizations.updateSettings.mockResolvedValue({
      organizationId: "org-a",
      name: update.name,
      timezone: update.timezone,
      businessHours: update.businessHours,
      allowDiscounts: update.allowDiscounts,
      version: 3,
    });

    await controller.updateCurrentSettings(update, "saas_lead_session=session-token");

    expect(organizations.updateSettings).toHaveBeenCalledWith(
      { organizationId: "org-a", userId: "user-a", role: "OWNER" },
      "org-a",
      {
        name: "Tentativa de acesso cruzado",
        timezone: "America/Recife",
        businessHours: update.businessHours,
        allowDiscounts: false,
      },
    );
    expect(organizations.updateSettings.mock.calls[0]?.[1]).not.toBe("org-b");
  });

  it("allows ADMIN to read and update the current organization's settings", async () => {
    const { controller, organizations } = createController("ADMIN");
    organizations.getSettings.mockResolvedValue({ organizationId: "org-a" });
    organizations.updateSettings.mockResolvedValue({ organizationId: "org-a", name: "Atualizada" });

    await expect(controller.getCurrentSettings("saas_lead_session=session-token")).resolves.toEqual({ organizationId: "org-a" });
    await expect(controller.updateCurrentSettings({ name: "Atualizada" }, "saas_lead_session=session-token")).resolves.toEqual({ organizationId: "org-a", name: "Atualizada" });
  });

  it("allows AGENT to read but rejects AGENT updates", async () => {
    const { controller, organizations } = createController("AGENT");
    organizations.getSettings.mockResolvedValue({ organizationId: "org-a" });

    await expect(controller.getCurrentSettings("saas_lead_session=session-token")).resolves.toEqual({ organizationId: "org-a" });
    await expect(controller.updateCurrentSettings({ name: "Bloqueada" }, "saas_lead_session=session-token")).rejects.toBeInstanceOf(ForbiddenException);
    expect(organizations.updateSettings).not.toHaveBeenCalled();
  });

  it("allows ADMIN to read a parametrized tenant but rejects a divergent tenant", async () => {
    const { controller, organizations } = createController("ADMIN");
    organizations.getSettings.mockResolvedValue({ organizationId: "org-a" });

    await expect(controller.getSettings("org-a", "saas_lead_session=session-token")).resolves.toEqual({ organizationId: "org-a" });
    await expect(controller.getSettings("org-b", "saas_lead_session=session-token")).rejects.toBeInstanceOf(ForbiddenException);
    expect(organizations.getSettings).toHaveBeenCalledTimes(1);
  });

  it("allows OWNER and ADMIN to update parametrized settings, but rejects AGENT", async () => {
    const owner = createController("OWNER");
    owner.organizations.updateSettings.mockResolvedValue({ organizationId: "org-a", name: "Owner" });
    await expect(owner.controller.updateSettings("org-a", { name: "Owner" }, "saas_lead_session=session-token")).resolves.toEqual({ organizationId: "org-a", name: "Owner" });

    const admin = createController("ADMIN");
    admin.organizations.updateSettings.mockResolvedValue({ organizationId: "org-a", name: "Admin" });
    await expect(admin.controller.updateSettings("org-a", { name: "Admin" }, "saas_lead_session=session-token")).resolves.toEqual({ organizationId: "org-a", name: "Admin" });

    const agent = createController("AGENT");
    await expect(agent.controller.updateSettings("org-a", { name: "Agent" }, "saas_lead_session=session-token")).rejects.toBeInstanceOf(ForbiddenException);
    expect(agent.organizations.updateSettings).not.toHaveBeenCalled();
  });
});
it.each([{value:[""]},{value:["a".repeat(181)]},{value:Array(9).fill("x")},{value:[123]}])("rejects invalid profile entry %s",async ({value})=>{
  const {controller,organizations}=createController();
  await expect(controller.updateCurrentSettings({goals:value as string[]},"saas_lead_session=token")).rejects.toMatchObject({status:400});
  expect(organizations.updateSettings).not.toHaveBeenCalled();
});
