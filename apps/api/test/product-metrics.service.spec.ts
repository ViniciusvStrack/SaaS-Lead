import { describe, expect, it } from "vitest";
import { ProductMetricsService } from "../src/modules/analytics/product-metrics.service.js";

const from = new Date("2026-01-01T00:00:00.000Z");
const to = new Date("2026-02-01T00:00:00.000Z");

describe("ProductMetricsService", () => {
  it("aggregates leads, suggestions and usage only for the requested organization", () => {
    const result = new ProductMetricsService().summarize({ organizationId: "org-a", from, to,
      leads: [{ organizationId: "org-a", createdAt: new Date("2026-01-10"), status: "WON" }, { organizationId: "org-a", createdAt: new Date("2026-01-11"), status: "OPEN" }, { organizationId: "org-b", createdAt: new Date("2026-01-12"), status: "WON" }],
      suggestions: [{ organizationId: "org-a", status: "SENT" }, { organizationId: "org-a", status: "REJECTED" }, { organizationId: "org-b", status: "APPROVED" }],
      usage: [{ organizationId: "org-a", planCode: "professional", metric: "ai.tokens", quantity: 10 }, { organizationId: "org-a", planCode: "professional", metric: "whatsapp.messages", quantity: 3 }, { organizationId: "org-b", planCode: "enterprise", metric: "ai.tokens", quantity: 999 }],
    });
    expect(result).toEqual({ period: { from: from.toISOString(), to: to.toISOString() }, leads: { total: 2, open: 1, won: 1, lost: 0, conversionRate: 0.5 }, suggestions: { total: 2, approved: 1, sent: 1, rejected: 1, approvalRate: 0.5 }, usage: { planCode: "professional", byMetric: { "ai.tokens": 10, "whatsapp.messages": 3, "telephony.seconds": 0, "billing.operations": 0 }, totalUnits: 13 } });
    expect(JSON.stringify(result)).not.toContain("org-a");
    expect(JSON.stringify(result)).not.toContain("org-b");
  });

  it("fails closed for invalid periods, negative usage and mixed plans", () => {
    const service = new ProductMetricsService();
    expect(() => service.summarize({ organizationId: "org-a", from: to, to: from, leads: [], suggestions: [], usage: [] })).toThrow("invalid metrics period");
    expect(() => service.summarize({ organizationId: "org-a", from, to, leads: [], suggestions: [], usage: [{ organizationId: "org-a", planCode: "a", metric: "ai.tokens", quantity: 1 }, { organizationId: "org-a", planCode: "b", metric: "ai.tokens", quantity: 1 }] })).toThrow("one plan");
  });
});
