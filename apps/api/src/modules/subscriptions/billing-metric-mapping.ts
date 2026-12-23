import type { DatabaseClient } from "@saas-lead/database";
export const BILLING_USAGE_METRICS = [
  "ai.tokens",
  "whatsapp.messages",
  "telephony.seconds",
  "billing.operations",
] as const;

export type BillingUsageMetric = (typeof BILLING_USAGE_METRICS)[number];

// Tokens measure provider cost. A commercial unit is one distinct conversation per UTC month.
export async function analyzedConversations(database: DatabaseClient, organizationId: string, now: Date) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const groups = await database.aIAnalysis.groupBy({
    by: ["conversationId"],
    where: { organizationId, createdAt: {
      gte: new Date(Date.UTC(year, month, 1)),
      lt: new Date(Date.UTC(year, month + 1, 1)),
    } },
  });
  return groups.length;
}
