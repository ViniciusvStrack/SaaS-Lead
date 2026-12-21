import { describe, expect, it } from "vitest";

import { MembershipsController } from "../src/modules/memberships/memberships.controller.js";

describe("MembershipsController contract", () => {
  it("rejects malformed invitation payloads before persistence", async () => {
    const controller = new MembershipsController({ create: async () => "unused" } as never, { requireSession: async () => ({ role: "OWNER", organizationId: "org", userId: "user" }) } as never);
    await expect(controller.create({ email: "bad" }, "cookie")).rejects.toThrow("valid email");
  });
});
