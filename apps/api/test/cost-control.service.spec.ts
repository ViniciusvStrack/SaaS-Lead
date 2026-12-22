import { describe, expect, it } from "vitest";
import { CostControlService } from "../src/modules/usage/cost-control.service.js";

describe("CostControlService", () => {
  it("reserves units before an external call and rejects the next call at the limit", () => {
    const service = new CostControlService();
    expect(service.reserve({ organizationId: "org-a", metric: "ai.tokens", quantity: 8, limit: 10 })).toMatchObject({ allowed: true, remaining: 2 });
    expect(service.reserve({ organizationId: "org-a", metric: "ai.tokens", quantity: 3, limit: 10 })).toMatchObject({ allowed: false, reason: "LIMIT_EXCEEDED", remaining: 2 });
    expect(service.snapshot({ organizationId: "org-a", metric: "ai.tokens", limit: 10 })).toMatchObject({ consumed: 8, remaining: 2 });
  });

  it("isolates counters by organization and metric", () => {
    const service = new CostControlService();
    service.reserve({ organizationId: "org-a", metric: "whatsapp.messages", quantity: 5, limit: 5 });
    expect(service.reserve({ organizationId: "org-b", metric: "whatsapp.messages", quantity: 5, limit: 5 })).toMatchObject({ allowed: true });
    expect(service.snapshot({ organizationId: "org-a", metric: "ai.tokens", limit: 5 })).toMatchObject({ consumed: 0 });
  });

  it("fails closed for invalid quantities and limits", () => {
    const service = new CostControlService();
    expect(service.reserve({ organizationId: "org-a", metric: "telephony.seconds", quantity: 0, limit: 10 })).toMatchObject({ allowed: false, reason: "INVALID_QUANTITY" });
    expect(service.reserve({ organizationId: "org-a", metric: "telephony.seconds", quantity: 1, limit: -1 })).toMatchObject({ allowed: false, reason: "LIMIT_EXCEEDED", limit: 0 });
  });

  it("exposes aggregate metrics without organization identifiers", () => {
    const service = new CostControlService();
    service.reserve({ organizationId: "secret-org", metric: "billing.operations", quantity: 2, limit: 10 });
    service.reserve({ organizationId: "secret-org", metric: "billing.operations", quantity: 20, limit: 10 });
    const metrics = service.metrics();
    expect(metrics["billing.operations"]).toEqual({ allowed: 1, rejected: 1, units: 2 });
    expect(JSON.stringify(metrics)).not.toContain("secret-org");
  });
});
