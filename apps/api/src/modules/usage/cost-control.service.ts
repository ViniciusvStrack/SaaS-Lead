import { Injectable } from "@nestjs/common";

export const COST_METRICS = ["ai.tokens", "whatsapp.messages", "telephony.seconds", "billing.operations"] as const;
export type CostMetric = (typeof COST_METRICS)[number];

export type CostDecision =
  | { allowed: true; metric: CostMetric; reserved: number; limit: number; remaining: number }
  | { allowed: false; metric: CostMetric; reason: "INVALID_QUANTITY" | "LIMIT_EXCEEDED"; limit?: number; remaining: number };

export type CostMetricSnapshot = { metric: CostMetric; consumed: number; limit: number; remaining: number };

type Counter = { consumed: number; limit: number };

/**
 * Fail-closed cost gate. Call reserve() before invoking an external provider.
 * Counters are process-local by design; persistence belongs to UsageRecorder/Prisma.
 * Metrics intentionally expose only metric names and aggregate counts, never tenant IDs.
 */
@Injectable()
export class CostControlService {
  private readonly counters = new Map<string, Counter>();
  private readonly metricTotals = new Map<CostMetric, { allowed: number; rejected: number; units: number }>();

  reserve(input: { organizationId: string; metric: CostMetric; quantity: number; limit: number }): CostDecision {
    const limit = normalizeLimit(input.limit);
    const quantity = normalizeQuantity(input.quantity);
    const key = `${input.organizationId}:${input.metric}`;
    const current = this.counters.get(key) ?? { consumed: 0, limit };
    current.limit = limit;
    const totals = this.metricTotals.get(input.metric) ?? { allowed: 0, rejected: 0, units: 0 };
    if (quantity === null) {
      totals.rejected += 1;
      this.metricTotals.set(input.metric, totals);
      return { allowed: false, metric: input.metric, reason: "INVALID_QUANTITY", remaining: Math.max(0, limit - current.consumed) };
    }
    if (current.consumed > limit - quantity) {
      totals.rejected += 1;
      this.metricTotals.set(input.metric, totals);
      return { allowed: false, metric: input.metric, reason: "LIMIT_EXCEEDED", limit, remaining: Math.max(0, limit - current.consumed) };
    }
    current.consumed += quantity;
    this.counters.set(key, current);
    totals.allowed += 1;
    totals.units += quantity;
    this.metricTotals.set(input.metric, totals);
    return { allowed: true, metric: input.metric, reserved: quantity, limit, remaining: limit - current.consumed };
  }

  snapshot(input: { organizationId: string; metric: CostMetric; limit: number }): CostMetricSnapshot {
    const limit = normalizeLimit(input.limit);
    const counter = this.counters.get(`${input.organizationId}:${input.metric}`);
    const consumed = counter?.consumed ?? 0;
    return { metric: input.metric, consumed, limit, remaining: Math.max(0, limit - consumed) };
  }

  metrics(): Readonly<Record<CostMetric, { allowed: number; rejected: number; units: number }>> {
    return Object.fromEntries(COST_METRICS.map((metric) => [metric, { ...(this.metricTotals.get(metric) ?? { allowed: 0, rejected: 0, units: 0 }) }])) as Record<CostMetric, { allowed: number; rejected: number; units: number }>;
  }
}

function normalizeQuantity(value: number): number | null {
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function normalizeLimit(value: number): number {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
