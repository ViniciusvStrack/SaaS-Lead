import { describe, expect, it, vi } from "vitest";

import { WhatsAppController } from "../src/modules/whatsapp/whatsapp.controller.js";

const session = {
  userId: "user-1",
  organizationId: "org-1",
  role: "OWNER" as const,
  expiresAt: new Date("2026-12-01T00:00:00Z"),
};

function createController() {
  const database = {
    organizationMember: {
      findUnique: vi.fn().mockResolvedValue({ organizationId: session.organizationId, status: "ACTIVE" }),
    },
    whatsAppAccount: {
      findMany: vi.fn(),
      findUnique: vi.fn().mockResolvedValue(undefined),
      upsert: vi.fn().mockResolvedValue({ id: "database-id" }),
    },
    whatsAppNumber: {
      findUnique: vi.fn().mockResolvedValue(undefined),
      upsert: vi.fn().mockResolvedValue({ id: "database-id" }),
    },
    $transaction: vi.fn(async (callback: (database: unknown) => unknown) => callback(database)),
  };
  const sessions = {
    requireSession: vi.fn().mockResolvedValue(session),
  };
  const authorization = {
    require: vi.fn(),
  };

  return {
    controller: new WhatsAppController(database as never, sessions as never, authorization as never),
    database,
    sessions,
  };
}

describe("WhatsAppController connections", () => {
  it("rejects a request without a session before accessing tenant data", async () => {
    const { controller, database, sessions } = createController();
    sessions.requireSession.mockRejectedValue(new Error("Authentication required"));

    await expect(controller.connections(undefined)).rejects.toThrow("Authentication required");
    expect(sessions.requireSession).toHaveBeenCalledWith(undefined);
    expect(database.organizationMember.findUnique).not.toHaveBeenCalled();
  });

  it("rejects a session whose organization membership is inactive", async () => {
    const { controller, database } = createController();
    database.organizationMember.findUnique.mockResolvedValue({ organizationId: session.organizationId, status: "SUSPENDED" });

    await expect(controller.connections("saas_lead_session=session-token")).rejects.toThrow("Authentication required");
    expect(database.whatsAppAccount.findMany).not.toHaveBeenCalled();
  });

  it.each([
    ["externalAccountId", { credentialReference: "secret-ref", externalNumberId: "number-1" }],
    ["credentialReference", { externalAccountId: "account-1", externalNumberId: "number-1" }],
    ["externalNumberId", { externalAccountId: "account-1", credentialReference: "secret-ref" }],
  ] as const)("validates the required %s field", async (_field, body) => {
    const { controller, database } = createController();

    await expect(controller.connect("saas_lead_session=session-token", body)).rejects.toThrow();
    expect(database.whatsAppAccount.upsert).not.toHaveBeenCalled();
    expect(database.whatsAppNumber.upsert).not.toHaveBeenCalled();
  });

  it("rejects credential references longer than 200 characters", async () => {
    const { controller, database } = createController();

    await expect(
      controller.connect("saas_lead_session=session-token", {
        externalAccountId: "account-1",
        credentialReference: "x".repeat(201),
        externalNumberId: "number-1",
      }),
    ).rejects.toThrow("credentialReference is required");
    expect(database.whatsAppAccount.upsert).not.toHaveBeenCalled();
  });

  it("upserts the account and number in the authenticated organization", async () => {
    const { controller, database } = createController();
    database.whatsAppAccount.upsert.mockResolvedValue({ id: "account-db-1" });
    database.whatsAppNumber.upsert.mockResolvedValue({ id: "number-db-1" });

    await expect(
      controller.connect("saas_lead_session=session-token", {
        externalAccountId: "account-1",
        credentialReference: "secret-ref",
        externalNumberId: "number-1",
        displayNumber: "+55 11 99999-0000",
      }),
    ).resolves.toEqual({ accountId: "account-db-1", numberId: "number-db-1", status: "ACTIVE" });

    expect(database.whatsAppAccount.upsert).toHaveBeenCalledWith({
      where: { externalAccountId: "account-1" },
      create: {
        organizationId: "org-1",
        externalAccountId: "account-1",
        credentialReference: "secret-ref",
      },
      update: {
        credentialReference: "secret-ref",
        status: "ACTIVE",
      },
    });
    expect(database.whatsAppNumber.upsert).toHaveBeenCalledWith({
      where: { externalNumberId: "number-1" },
      create: {
        organizationId: "org-1",
        accountId: "account-db-1",
        externalNumberId: "number-1",
        displayNumber: "+55 11 99999-0000",
      },
      update: {
        accountId: "account-db-1",
        displayNumber: "+55 11 99999-0000",
        status: "ACTIVE",
      },
    });
  });

  it("rejects an account already owned by another organization", async () => {
    const { controller, database } = createController();
    database.whatsAppAccount.findUnique.mockResolvedValue({ organizationId: "org-other" });

    await expect(controller.connect("saas_lead_session=session-token", {
      externalAccountId: "account-1", credentialReference: "secret-ref", externalNumberId: "number-1",
    })).rejects.toThrow("belongs to another organization");
    expect(database.whatsAppAccount.upsert).not.toHaveBeenCalled();
  });

  it("rejects a number already owned by another organization without changing either owner", async () => {
    const { controller, database } = createController();
    database.whatsAppNumber.findUnique.mockResolvedValue({ organizationId: "org-other" });

    await expect(controller.connect("saas_lead_session=session-token", {
      externalAccountId: "account-1", credentialReference: "secret-ref", externalNumberId: "number-1",
    })).rejects.toThrow("belongs to another organization");

    expect(database.whatsAppAccount.upsert).not.toHaveBeenCalled();
    expect(database.whatsAppNumber.upsert).not.toHaveBeenCalled();
  });

  it("reconnects the same organization without writing a new organization owner", async () => {
    const { controller, database } = createController();
    database.whatsAppAccount.findUnique.mockResolvedValue({ organizationId: "org-1" });
    database.whatsAppNumber.findUnique.mockResolvedValue({ organizationId: "org-1" });
    database.whatsAppAccount.upsert.mockResolvedValue({ id: "account-db-1" });
    database.whatsAppNumber.upsert.mockResolvedValue({ id: "number-db-1" });

    await controller.connect("saas_lead_session=session-token", {
      externalAccountId: "account-1", credentialReference: "rotated-secret", externalNumberId: "number-1",
    });

    expect(database.whatsAppAccount.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: { credentialReference: "rotated-secret", status: "ACTIVE" } }));
    expect(database.whatsAppNumber.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: { accountId: "account-db-1", status: "ACTIVE" } }));
    expect(database.whatsAppAccount.upsert.mock.calls[0]![0].update).not.toHaveProperty("organizationId");
    expect(database.whatsAppNumber.upsert.mock.calls[0]![0].update).not.toHaveProperty("organizationId");
  });

  it("evaluates ownership checks inside the transaction", async () => {
    const { controller, database } = createController();
    await controller.connect("saas_lead_session=session-token", {
      externalAccountId: "account-1", credentialReference: "secret-ref", externalNumberId: "number-1",
    });

    expect(database.$transaction).toHaveBeenCalledTimes(1);
    expect(database.whatsAppAccount.findUnique).toHaveBeenCalled();
    expect(database.whatsAppNumber.findUnique).toHaveBeenCalled();
  });

  it("does not include organization reassignment in an existing number update", async () => {
    const { controller, database } = createController();
    database.whatsAppAccount.findUnique.mockResolvedValue({ organizationId: "org-1" });
    database.whatsAppNumber.findUnique.mockResolvedValue({ organizationId: "org-1" });
    database.whatsAppAccount.upsert.mockResolvedValue({ id: "account-db-1" });
    database.whatsAppNumber.upsert.mockResolvedValue({ id: "number-db-1" });

    await controller.connect("saas_lead_session=session-token", {
      externalAccountId: "account-1", credentialReference: "secret-ref", externalNumberId: "number-1",
    });

    const numberUpsert = database.whatsAppNumber.upsert.mock.calls[0]![0];
    expect(numberUpsert.update).not.toHaveProperty("organizationId");
    expect(numberUpsert.update).toHaveProperty("accountId", "account-db-1");
  });

  it("does not write anything when ownership validation detects a conflicting account", async () => {
    const { controller, database } = createController();
    database.whatsAppAccount.findUnique.mockResolvedValue({ organizationId: "org-other" });

    await expect(controller.connect("saas_lead_session=session-token", {
      externalAccountId: "account-1", credentialReference: "secret-ref", externalNumberId: "number-1",
    })).rejects.toThrow("belongs to another organization");

    expect(database.whatsAppAccount.upsert).not.toHaveBeenCalled();
    expect(database.whatsAppNumber.upsert).not.toHaveBeenCalled();
  });
});
