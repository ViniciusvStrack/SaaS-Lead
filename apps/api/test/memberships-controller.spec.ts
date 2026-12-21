import { describe, expect, it, vi } from "vitest";

import { MembershipsController } from "../src/modules/memberships/memberships.controller.js";

describe("MembershipsController contract", () => {
  it("rejects malformed invitation payloads before persistence", async () => {
    const controller = new MembershipsController({ create: async () => "unused" } as never, { requireSession: async () => ({ role: "OWNER", organizationId: "org", userId: "user" }) } as never);
    await expect(controller.create({ email: "bad" }, "cookie")).rejects.toThrow("valid email");
  });

  it("uses the authenticated session user instead of a forged body userId", async () => {
    const accept = vi.fn().mockResolvedValue({ organizationId: "org" });
    const controller = new MembershipsController({ accept } as never, { requireSession: async () => ({ role: "AGENT", organizationId: "org", userId: "session-user" }) } as never);
    await controller.accept({ token: "invite", userId: "forged-user" }, "saas_lead_session=session");
    expect(accept).toHaveBeenCalledWith("invite", "session-user");
  });

  it("rejects invitation acceptance without a token", async () => {
    const controller = new MembershipsController({ accept: vi.fn() } as never, { requireSession: vi.fn() } as never);
    await expect(controller.accept({}, "cookie")).rejects.toThrow("token is required");
  });
});
