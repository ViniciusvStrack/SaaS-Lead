import { describe, expect, it, vi } from "vitest";
import { createTenantContext } from "@saas-lead/database";
import { PolicyEngine } from "@saas-lead/policy";
import { OutboundApprovalService, InMemoryOutboundStore } from "../../src/modules/outbound/outbound-approval.service.js";
import { SubscriptionEntitlementService } from "../../src/modules/subscriptions/subscription-entitlement.service.js";
import { DatabaseClient } from "@saas-lead/database";

interface DatabaseMock {
  subscription: {
    findFirst: (args: { where: Record<string, unknown>; include?: Record<string, unknown>; orderBy?: Record<string, unknown> }) => Promise<Record<string, unknown> | null>;
  };
  usageRecord: {
    aggregate: (args: { where: Record<string, unknown>; _sum?: Record<string, unknown> }) => Promise<{ _sum: { quantity: number | null } }>;
  };
}

function makeDatabase(overrides: Partial<DatabaseMock> = {}) {
  const db: DatabaseMock = {
    subscription: {
      findFirst: overrides.subscription?.findFirst
        ?? (async () => ({
          id: "sub-1",
          organizationId: "org-a",
          planId: "plan-1",
          provider: "mercadopago",
          status: "ACTIVE",
          plan: {
            id: "plan-1",
            code: "essential",
            name: "Essencial",
            entitlements: { "outbound.send": 3 },
          },
          trialEndsAt: null,
          currentPeriodEndsAt: null,
          lastEventAt: null,
        }),
    },
    usageRecord: {
      aggregate: overrides.usageRecord?.aggregate
        ?? (async () => ({ _sum: { quantity: null } })),
    },
  };
  return { db };
}

describe("Outbound limit enforcement", () => {
  const tenant = createTenantContext({ organizationId: "org-a", userId: "user-a", role: "AGENT" });

  it("aprova envio quando há limite disponível", async () => {
    const { db } = makeDatabase();
    const store = new InMemoryOutboundStore();
    const policy = new PolicyEngine();
    const entitlement = new SubscriptionEntitlementService(db as unknown as DatabaseClient);
    const service = new OutboundApprovalService(store, policy, { queue: store, entitlement });

    const result = await service.approve(tenant, {
      conversationId: "conv-1",
      content: "Olá, posso ajudar?",
      idempotencyKey: "approve-1",
      context: {
        consentStatus: "GRANTED",
        optedOut: false,
        withinCustomerCareWindow: true,
        templateStatus: undefined,
        cooldownSatisfied: true,
        accountActive: true,
      },
    });

    expect(result.status).toBe("APPROVED");
  });

  it("bloqueia quando o limite de envio foi atingido", async () => {
    const { db } = makeDatabase();
    const store = new InMemoryOutboundStore();
    const policy = new PolicyEngine();
    const entitlement = new SubscriptionEntitlementService(db as unknown as DatabaseClient);
    const service = new OutboundApprovalService(store, policy, { queue: store, entitlement });

    // Primeiro uso - deve aprovar
    const first = await service.approve(tenant, {
      conversationId: "conv-1",
      content: "Primeira mensagem",
      idempotencyKey: "approve-1",
      context: {
        consentStatus: "GRANTED",
        optedOut: false,
        withinCustomerCareWindow: true,
        templateStatus: undefined,
        cooldownSatisfied: true,
        accountActive: true,
      },
    });
    expect(first.status).toBe("APPROVED");

    // Segundo uso - ainda dentro do limite (3)
    const second = await service.approve(tenant, {
      conversationId: "conv-2",
      content: "Segunda mensagem",
      idempotencyKey: "approve-2",
      context: {
        consentStatus: "GRANTED",
        optedOut: false,
        withinCustomerCareWindow: true,
        templateStatus: undefined,
        cooldownSatisfied: true,
        accountActive: true,
      },
    });
    expect(second.status).toBe("APPROVED");

    // Terceiro uso - ainda dentro do limite
    const third = await service.approve(tenant, {
      conversationId: "conv-3",
      content: "Terceira mensagem",
      idempotencyKey: "approve-3",
      context: {
        consentStatus: "GRANTED",
        optedOut: false,
        withinCustomerCareWindow: true,
        templateStatus: undefined,
        cooldownSatisfied: true,
        accountActive: true,
      },
    });
    expect(third.status).toBe("APPROVED");

    // Quarto uso - deve bloquear (limite de 3 atingido)
    const fourth = await service.approve(tenant, {
      conversationId: "conv-4",
      content: "Quarta mensagem",
      idempotencyKey: "approve-4",
      context: {
        consentStatus: "GRANTED",
        optedOut: false,
        withinCustomerCareWindow: true,
        templateStatus: undefined,
        cooldownSatisfied: true,
        accountActive: true,
      },
    });
    expect(fourth.status).toBe("BLOCKED");
    expect(fourth.policyDecision.reasons).toContain("LIMIT_EXCEEDED");
  });

  it("aprova quando não há limite definido para a ação", async () => {
    const { db } = makeDatabase({
      subscription: {
        findFirst: async () => ({
          id: "sub-1",
          organizationId: "org-a",
          planId: "plan-1",
          provider: "mercadopago",
          status: "ACTIVE",
          plan: {
            id: "plan-1",
            code: "essential",
            name: "Essencial",
            entitlements: {}, // sem limite definido para outbound.send
          },
          trialEndsAt: null,
        }),
      },
    });
    const store = new InMemoryOutboundStore();
    const policy = new PolicyEngine();
    const entitlement = new SubscriptionEntitlementService(db as unknown as DatabaseClient);
    const service = new OutboundApprovalService(store, policy, { queue: store, entitlement });

    const result = await service.approve(tenant, {
      conversationId: "conv-1",
      content: "Olá",
      idempotencyKey: "approve-1",
      context: {
        consentStatus: "GRANTED",
        optedOut: false,
        withinCustomerCareWindow: true,
        templateStatus: undefined,
        cooldownSatisfied: true,
        accountActive: true,
      },
    });

    expect(result.status).toBe("APPROVED");
  });

  it("bloqueia quando não há assinatura ativa", async () => {
    const { db } = makeDatabase({
      subscription: {
        findFirst: async () => null, // sem assinatura
      },
    });
    const store = new InMemoryOutboundStore();
    const policy = new PolicyEngine();
    const entitlement = new SubscriptionEntitlementService(db as unknown as DatabaseClient);
    const service = new OutboundApprovalService(store, policy, { queue: store, entitlement });

    const result = await service.approve(tenant, {
      conversationId: "conv-1",
      content: "Olá",
      idempotencyKey: "approve-1",
      context: {
        consentStatus: "GRANTED",
        optedOut: false,
        withinCustomerCareWindow: true,
        templateStatus: undefined,
        cooldownSatisfied: true,
        accountActive: true,
      },
    });

    expect(result.status).toBe("BLOCKED");
  });
});
