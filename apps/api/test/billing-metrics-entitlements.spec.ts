import { describe, expect, it, vi } from "vitest";
import { entitlementKeyForUsageMetric, usageMetricForEntitlementKey } from "../src/modules/subscriptions/billing-metric-mapping.js";
import { SubscriptionEntitlementService } from "../src/modules/subscriptions/subscription-entitlement.service.js";

describe("billing metrics and entitlements", () => {
  it("uses the catalog key for AI usage while keeping persisted metric names stable", () => {
    expect(entitlementKeyForUsageMetric("ai.tokens")).toBe("messages.analyze");
    expect(usageMetricForEntitlementKey("messages.analyze")).toBe("ai.tokens");
  });

  it("does not invent a limit for metrics without a catalog entitlement", () => {
    expect(entitlementKeyForUsageMetric("whatsapp.messages")).toBe("whatsapp.messages");
    expect(usageMetricForEntitlementKey("whatsapp.messages")).toBe("whatsapp.messages");
  });

  it("authorizes the catalog action against the corresponding tenant usage", async () => {
    const aggregate = vi.fn().mockResolvedValue({ _sum: { quantity: 1_999 } });
    const database = {
      subscription: { findFirst: vi.fn().mockResolvedValue({ status: "ACTIVE", plan: { code: "essential", name: "Essencial", entitlements: { "messages.analyze": 2_000 } } }) },
      usageRecord: { aggregate },
    };
    const result = await new SubscriptionEntitlementService(database as never, () => new Date("2026-11-09T12:00:00Z"))
      .authorize({ organizationId: "org-a", action: "messages.analyze" });
    expect(result).toMatchObject({ allowed: true, remaining: 1 });
    expect(aggregate).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ organizationId: "org-a", metric: "ai.tokens" }) }));
  });
});
