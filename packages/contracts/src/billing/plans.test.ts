import { describe, expect, it } from "vitest";
import { COMMERCIAL_PLANS, findCommercialPlan } from "./plans.js";

describe("commercial billing catalog", () => {
  it("matches the four seeded plan codes and has unique prices", () => {
    expect(COMMERCIAL_PLANS.map((plan) => plan.code)).toEqual(["essential", "professional", "performance", "jarvis"]);
    expect(new Set(COMMERCIAL_PLANS.map((plan) => plan.priceBrl)).size).toBe(COMMERCIAL_PLANS.length);
  });

  it("exposes the same numeric limits used by entitlement checks", () => {
    expect(findCommercialPlan("essential")?.entitlements).toMatchObject({ "messages.analyze": 2000, "users.seat": 3, "whatsapp.number": 1 });
    expect(findCommercialPlan("jarvis")?.entitlements).toMatchObject({ "messages.analyze": 60000, "jarvis.minutes": 300 });
  });

  it("fails closed for an unknown plan", () => {
    expect(findCommercialPlan("enterprise")).toBeUndefined();
  });
});
