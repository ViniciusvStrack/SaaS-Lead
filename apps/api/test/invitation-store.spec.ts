import { describe, expect, it, vi } from "vitest";

import { PrismaInvitationStore } from "../src/modules/memberships/invitation.service.js";

describe("PrismaInvitationStore", () => {
  it("upserts and reads an invitation by token hash", async () => {
    const record = { tokenHash: "hash", email: "owner@example.com", organizationId: "org", role: "ADMIN" as const, expiresAt: new Date("2030-01-01") };
    const database = { invitation: { upsert: vi.fn().mockResolvedValue(record), findUnique: vi.fn().mockResolvedValue(record) } };
    const store = new PrismaInvitationStore(database as never);

    await store.save(record);
    const result = await store.findByHash(record.tokenHash);

    expect(database.invitation.upsert).toHaveBeenCalledOnce();
    expect(result).toEqual(record);
  });
});
