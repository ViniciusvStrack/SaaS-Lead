import { describe, expect, it, vi } from "vitest";
import { AuthorizationService } from "../src/modules/auth/authorization.service.js";
import type { SessionService, SessionRecord } from "../src/modules/auth/session.service.js";
import { SubscriptionsController } from "../src/modules/subscriptions/subscriptions.controller.js";

const organizationId = "org-a";
const session = (role: SessionRecord["role"]): SessionRecord => ({ userId: "user-a", organizationId, role, tokenHash: "hash", expiresAt: new Date("2030-01-01") });

function setup(role: SessionRecord["role"]) {
  const sessions = { requireSession: vi.fn().mockResolvedValue(session(role)) } as unknown as SessionService;
  const database = { organizationMember: { findUnique: vi.fn().mockResolvedValue({ organizationId, role, status: "ACTIVE", organization: { status: "ACTIVE" }, user: { status: "ACTIVE" } }) } };
  const store = { findByIdempotency: vi.fn().mockResolvedValue(undefined), create: vi.fn().mockResolvedValue({ id: "sub-1", status: "INCOMPLETE", externalSubscriptionId: "preapproval-1" }), findByOrganization: vi.fn().mockResolvedValue(undefined) };
  const provider = { createSubscription: vi.fn().mockResolvedValue({ externalSubscriptionId: "preapproval-1", checkoutUrl: "https://checkout.example" }) };
  const controller = new SubscriptionsController(provider as never, store as never, "secret", sessions, new AuthorizationService(), database as never, {} as never);
  return { controller, provider, store };
}

describe("SubscriptionsController billing authorization", () => {
  it("allows OWNER to create a subscription", async () => {
    const { controller, provider } = setup("OWNER");
    await expect(controller.create("saas_lead_session=token", { planCode: "professional_v2", payerEmail: "owner@example.com" })).resolves.toMatchObject({ id: "sub-1" });
    expect(provider.createSubscription).toHaveBeenCalledWith(expect.objectContaining({ organizationId }));
  });

  it.each(["jarvis", "professional", "enterprise"])("blocks %s before checkout", async planCode => {
    const { controller, provider } = setup("OWNER");
    await expect(controller.create("saas_lead_session=token", { planCode, payerEmail: "owner@example.com" })).rejects.toThrow("Plano indisponível");
    expect(provider.createSubscription).not.toHaveBeenCalled();
  });

  it.each(["ADMIN", "AGENT"] as const)("rejects %s without billing.manage", async (role) => {
    const { controller, provider } = setup(role);
    await expect(controller.create("saas_lead_session=token", { planCode: "professional_v2", payerEmail: "user@example.com" })).rejects.toThrow("Insufficient permissions");
    expect(provider.createSubscription).not.toHaveBeenCalled();
  });

  it("keeps current readable for AGENT without billing.manage", async () => {
    const { controller } = setup("AGENT");
    await expect(controller.current("saas_lead_session=token")).resolves.toEqual({ subscription: null });
  });
});
