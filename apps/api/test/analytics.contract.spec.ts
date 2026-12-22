import { describe, expect, it } from "vitest";
import { ProductMetricsService } from "../src/modules/analytics/product-metrics.service.js";

describe("analytics product-metrics contract", () => {
  it("returns only aggregate tenant-safe fields", () => {
    const result = new ProductMetricsService().summarizeDatabase({ organizationId: "tenant-a", from: new Date("2026-01-01"), to: new Date("2026-02-01"), leads: [{ organizationId: "tenant-a", createdAt: new Date("2026-01-02"), status: "WON" }], suggestions: [], usage: [{ organizationId: "tenant-a", planCode: "pro", metric: "ai.tokens", quantity: 4 }] });
    expect(result.usage.planCode).toBe("pro");
    expect(result).not.toHaveProperty("organizationId");
    expect(JSON.stringify(result)).not.toMatch(/tenant-a|email|phone|contact|content/i);
  });
  it("rejects mixed plans and invalid periods", () => {
    const service = new ProductMetricsService();
    expect(() => service.summarizeDatabase({ organizationId: "tenant-a", from: new Date("2026-02-01"), to: new Date("2026-01-01"), leads: [], suggestions: [], usage: [] })).toThrow("invalid metrics period");
    expect(() => service.summarizeDatabase({ organizationId: "tenant-a", from: new Date("2026-01-01"), to: new Date("2026-02-01"), leads: [], suggestions: [], usage: [{ organizationId: "tenant-a", planCode: "a", metric: "ai.tokens", quantity: 1 }, { organizationId: "tenant-a", planCode: "b", metric: "ai.tokens", quantity: 1 }] })).toThrow("one plan");
  });
});
