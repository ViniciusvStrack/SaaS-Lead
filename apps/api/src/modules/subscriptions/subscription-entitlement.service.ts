import type { DatabaseClient } from "@saas-lead/database";
import type { PlanContract, SubscriptionStatus } from "@saas-lead/contracts";
import { EntitlementService, type EntitlementDecision } from "./entitlement.service.js";
import { analyzedConversations } from "./billing-metric-mapping.js";

export class SubscriptionEntitlementService {
  private readonly rules = new EntitlementService();

  constructor(private readonly database: DatabaseClient, private readonly now: () => Date = () => new Date()) {}

  async authorize(input: { organizationId: string; action: string }): Promise<EntitlementDecision> {
    const subscription = await this.database.subscription.findFirst({ where: { organizationId: input.organizationId }, include: { plan: true }, orderBy: { createdAt: "desc" } });
    if (!subscription) return { allowed: false, reason: "SUBSCRIPTION_INACTIVE" };
    const now = this.now();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const usage = input.action === "messages.analyze"
      ? await analyzedConversations(this.database, input.organizationId, now)
      : (await this.database.usageRecord.aggregate({
          where: { organizationId: input.organizationId, metric: input.action, occurredAt: { gte: start } },
          _sum: { quantity: true },
        }))._sum.quantity ?? 0;
    return this.rules.can({ action: input.action, usage, plan: { code: subscription.plan.code, name: subscription.plan.name, entitlements: subscription.plan.entitlements as Record<string, number> } as PlanContract, subscription: { status: subscription.status as SubscriptionStatus, ...(subscription.trialEndsAt ? { trialEndsAt: subscription.trialEndsAt } : {}) }, now });
  }
}
