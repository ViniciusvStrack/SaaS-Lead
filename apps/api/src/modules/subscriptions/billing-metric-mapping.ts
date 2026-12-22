export const BILLING_USAGE_METRICS = [
  "ai.tokens",
  "whatsapp.messages",
  "telephony.seconds",
  "billing.operations",
] as const;

export type BillingUsageMetric = (typeof BILLING_USAGE_METRICS)[number];

/** Maps persisted usage metrics to the stable entitlement keys in the plan catalog. */
export const ENTITLEMENT_FOR_USAGE_METRIC: Readonly<Partial<Record<BillingUsageMetric, string>>> = {
  "ai.tokens": "messages.analyze",
};

export function entitlementKeyForUsageMetric(metric: string): string {
  return ENTITLEMENT_FOR_USAGE_METRIC[metric as BillingUsageMetric] ?? metric;
}

export function usageMetricForEntitlementKey(action: string): string {
  if (action === "messages.analyze") return "ai.tokens";
  return action;
}
