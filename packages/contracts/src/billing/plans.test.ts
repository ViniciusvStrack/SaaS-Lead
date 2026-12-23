import { describe, expect, it } from "vitest";
import { COMMERCIAL_PLANS, findCommercialPlan } from "./plans.js";

describe("commercial billing catalog", () => {
  it("matches the three seeded plan codes and has unique prices", () => {
    expect(COMMERCIAL_PLANS.map((plan) => plan.code)).toEqual(["essential_v2", "professional_v2", "business_v2"]);
    expect(new Set(COMMERCIAL_PLANS.map((plan) => plan.priceBrl)).size).toBe(COMMERCIAL_PLANS.length);
  });

  it("exposes the same numeric limits used by entitlement checks", () => {
    expect(findCommercialPlan("essential_v2")?.entitlements).toMatchObject({ "messages.analyze": 500, "users.seat": 2, "whatsapp.number": 1 });
    expect(findCommercialPlan("business_v2")?.entitlements).toMatchObject({ "messages.analyze": 4000, "jarvis.minutes": 0 });
  });

  it("fails closed for an unknown plan", () => {
    expect(findCommercialPlan("jarvis")).toBeUndefined();
    expect(findCommercialPlan("enterprise")).toBeUndefined();
  });
});
