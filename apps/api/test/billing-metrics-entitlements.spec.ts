import { expect, it, vi } from "vitest";
import { SubscriptionEntitlementService } from "../src/modules/subscriptions/subscription-entitlement.service.js";

it.each([0, 1, 2, 3])("counts %i distinct conversations independently of token costs", async count => {
  const groupBy = vi.fn().mockResolvedValue(Array.from({length: count}, (_, i) => ({conversationId: String(i)})));
  const database = {
    subscription: { findFirst: vi.fn().mockResolvedValue({ status: "ACTIVE", plan: { code: "essential", name: "Essencial", entitlements: { "messages.analyze": 2 } } }) },
    aIAnalysis: { groupBy },
    usageRecord: { aggregate: vi.fn().mockResolvedValue({ _sum: {quantity: 8500} }) },
  };
  const result = await new SubscriptionEntitlementService(database as never, () => new Date("2026-12-31T23:59:59Z"))
    .authorize({ organizationId: "org-a", action: "messages.analyze" });
  expect(result).toMatchObject(count < 2 ? { allowed: true, remaining: 2-count } : { allowed: false, reason: "LIMIT_EXCEEDED" });
  expect(groupBy).toHaveBeenCalledWith({ by: ["conversationId"], where: {organizationId:"org-a",
    createdAt:{gte:new Date("2026-12-01T00:00:00Z"),lt:new Date("2027-01-01T00:00:00Z")} } });
  expect(database.usageRecord.aggregate).not.toHaveBeenCalled();
});
