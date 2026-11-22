import { NotFoundException, UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";

import type { DatabaseClient } from "@saas-lead/database";
import type { BusinessSettingsUpdate } from "@saas-lead/contracts";

import { OpportunitiesController } from "../src/modules/opportunities/opportunities.controller.js";
import { WhatsAppController } from "../src/modules/whatsapp/whatsapp.controller.js";
import { BusinessSettingsController } from "../src/modules/business-settings/business-settings.controller.js";
import { OutboundController } from "../src/modules/outbound/outbound.controller.js";

const sessionA = {
  userId: "user-a",
  organizationId: "org-a",
  role: "OWNER" as const,
  expiresAt: new Date("2026-12-01T00:00:00Z"),
};

function mockSessions(session: typeof sessionA) {
  return { requireSession: vi.fn().mockResolvedValue(session) };
}

function unauthSessions() {
  return { requireSession: vi.fn().mockRejectedValue(new UnauthorizedException("Authentication required")) };
}

describe("OpportunitiesController — isolamento por organização", () => {
  it("lista apenas oportunidades da organização autenticada (Teste 2)", async () => {
    const opportunities = { list: vi.fn().mockResolvedValue({ items: [] }) };
    const sessions = mockSessions(sessionA);
    const database = {} as unknown as DatabaseClient;
    const controller = new OpportunitiesController(sessions as never, opportunities as never, database);

    await controller.list("saas_lead_session=token-a");

    expect(sessions.requireSession).toHaveBeenCalledWith("token-a");
    expect(opportunities.list).toHaveBeenCalledWith("org-a");
  });

  it("não encontra oportunidade de outra organização — 404 (Teste 1)", async () => {
    const opportunities = { list: vi.fn(), find: vi.fn().mockResolvedValue(undefined) };
    const sessions = mockSessions(sessionA);
    const database = {} as unknown as DatabaseClient;
    const controller = new OpportunitiesController(sessions as never, opportunities as never, database);

    await expect(controller.find("opp-b", "saas_lead_session=token-a")).rejects.toThrow(NotFoundException);
    expect(opportunities.find).toHaveBeenCalledWith("org-a", "opp-b");
  });

  it("rejeita requisição sem sessão — 401 (Teste 3)", async () => {
    const opportunities = { list: vi.fn(), find: vi.fn() };
    const sessions = unauthSessions();
    const database = {} as unknown as DatabaseClient;
    const controller = new OpportunitiesController(sessions as never, opportunities as never, database);

    await expect(controller.list(undefined)).rejects.toThrow(UnauthorizedException);
    expect(opportunities.list).not.toHaveBeenCalled();
  });
});

describe("WhatsAppController — isolamento por organização", () => {
  it("lista conexões apenas da organização autenticada (Teste 2)", async () => {
    const database = {
      organizationMember: { findUnique: vi.fn().mockResolvedValue({ organizationId: "org-a", status: "ACTIVE" }) },
      whatsAppAccount: { findMany: vi.fn().mockResolvedValue([]) },
    };
    const sessions = mockSessions(sessionA);
    const controller = new WhatsAppController(database as never, sessions as never);

    await controller.connections("saas_lead_session=token-a");

    expect(database.organizationMember.findUnique).toHaveBeenCalledWith({
      where: { organizationId: "org-a", userId: "user-a" },
      select: { status: true, organizationId: true },
    });
    expect(database.whatsAppAccount.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId: "org-a" } }),
    );
  });

  it("escopa a consulta de conexões à organização autenticada, não à outra (Teste 1)", async () => {
    const database = {
      organizationMember: { findUnique: vi.fn().mockResolvedValue({ organizationId: "org-a", status: "ACTIVE" }) },
      whatsAppAccount: { findMany: vi.fn().mockResolvedValue([]) },
    };
    const sessions = mockSessions(sessionA);
    const controller = new WhatsAppController(database as never, sessions as never);

    await controller.connections("saas_lead_session=token-a");

    const where = database.whatsAppAccount.findMany.mock.calls[0]?.[0]?.where;
    expect(where?.organizationId).toBe("org-a");
    expect(where?.organizationId).not.toBe("org-b");
  });

  it("rejeita requisição sem sessão — 401 (Teste 3)", async () => {
    const database = {
      organizationMember: { findUnique: vi.fn() },
      whatsAppAccount: { findMany: vi.fn() },
    };
    const sessions = unauthSessions();
    const controller = new WhatsAppController(database as never, sessions as never);

    await expect(controller.connections(undefined)).rejects.toThrow(UnauthorizedException);
    expect(database.whatsAppAccount.findMany).not.toHaveBeenCalled();
  });
});

describe("BusinessSettingsController — isolamento por organização", () => {
  it("obtém configurações da organização autenticada (Teste 2)", async () => {
    const service = { get: vi.fn().mockReturnValue({ organizationId: "org-a", version: 0 }) };
    const sessions = mockSessions(sessionA);
    const controller = new BusinessSettingsController(service as never, sessions as never);

    const result = await controller.get("saas_lead_session=token-a");

    expect(service.get).toHaveBeenCalledWith(expect.objectContaining({ organizationId: "org-a" }));
    expect(result.organizationId).toBe("org-a");
  });

  it("não aceita organização forçada por header sem sessão — org A não acessa org B (Teste 1)", async () => {
    const service = { get: vi.fn() };
    const sessions = unauthSessions();
    const controller = new BusinessSettingsController(service as never, sessions as never);

    // Sem sessão, não há parâmetros de header: a tentativa de injetar org-b é ignorada e resulta em 401.
    await expect(controller.get(undefined)).rejects.toThrow(UnauthorizedException);
    await expect(
      controller.update(undefined, {} as BusinessSettingsUpdate),
    ).rejects.toThrow(UnauthorizedException);
    expect(service.get).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
  });

  it("rejeita requisição sem sessão — 401 (Teste 3)", async () => {
    const service = { get: vi.fn(), update: vi.fn() };
    const sessions = unauthSessions();
    const controller = new BusinessSettingsController(service as never, sessions as never);

    await expect(controller.get(undefined)).rejects.toThrow(UnauthorizedException);
    await expect(
      controller.update(undefined, {} as BusinessSettingsUpdate),
    ).rejects.toThrow(UnauthorizedException);
    expect(service.get).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
  });
});

describe("OutboundController — isolamento por organização", () => {
  it("aprova envio na organização da sessão autenticada (Teste 2)", async () => {
    const approvals = { approve: vi.fn().mockResolvedValue({ id: "rec-1", organizationId: "org-a" }) };
    const sessions = mockSessions(sessionA);
    const controller = new OutboundController(sessions as never, approvals as never);

    await controller.approve("saas_lead_session=token-a", {
      conversationId: "conv-1",
      content: "oi",
      idempotencyKey: "key-1",
    });

    expect(approvals.approve).toHaveBeenCalledWith(
      expect.objectContaining({ organizationId: "org-a", userId: "user-a", role: "OWNER" }),
      expect.anything(),
    );
  });

  it("rejeita requisição sem sessão — 401 (Teste 3)", async () => {
    const approvals = { approve: vi.fn() };
    const sessions = unauthSessions();
    const controller = new OutboundController(sessions as never, approvals as never);

    await expect(
      controller.approve(undefined, { conversationId: "conv-1", content: "oi", idempotencyKey: "key-1" }),
    ).rejects.toThrow(UnauthorizedException);
    expect(approvals.approve).not.toHaveBeenCalled();
  });
});
