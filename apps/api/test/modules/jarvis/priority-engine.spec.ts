import { describe, expect, it } from "vitest";
import { PriorityEngine, PriorityScore, PriorityLevel } from "../../../src/modules/jarvis/priority-engine.js";

describe("PriorityEngine", () => {
  const engine = new PriorityEngine();

  const baseOpportunity = {
    id: "opp-1",
    organizationId: "org-a",
    type: "COMPANY_NO_RESPONSE",
    priority: "URGENT",
    status: "OPEN",
    knownValue: 5000,
    detectedAt: new Date("2026-12-10T10:00:00Z"),
    hasSuggestion: true,
    hasOutbound: false,
    cooldownActive: false,
  };

  it("aprova oportunidade com alta prioridade e sugestão aprovada", () => {
    const result = engine.calculate(baseOpportunity);
    expect(result.status).toBe("APPROVED");
    expect(result.score).toBeGreaterThan(70);
    expect(result.level).toBe("CRITICAL");
    expect(result.reasons).toContain("has_approved_suggestion");
    expect(result.reasons).toContain("high_urgency");
  });

  it("bloqueia oportunidade sem sugestão aprovada", async () => {
    const result = engine.calculate({
      ...baseOpportunity,
      hasSuggestion: false,
    });
    expect(result.status).toBe("BLOCKED");
    expect(result.reasons).toContain("no_approved_suggestion");
  });

  it("bloqueia quando já há outbound enviado", async () => {
    const result = engine.calculate({
      ...baseOpportunity,
      hasOutbound: true,
    });
    expect(result.status).toBe("BLOCKED");
    expect(result.reasons).toContain("outbound_already_sent");
  });

  it("dá prioridade baixa para oportunidade com prioridade LOW", async () => {
    const result = engine.calculate({
      ...baseOpportunity,
      priority: "LOW",
      knownValue: 100,
    });
    expect(result.score).toBeLessThan(50);
    expect(result.level).toBe("LOW");
  });

  it("reduz prioridade quando cooldown está ativo", async () => {
    const result = engine.calculate({
      ...baseOpportunity,
      cooldownActive: true,
    });
    expect(result.score).toBeLessThan(60);
    expect(result.reasons).toContain("cooldown_active");
  });

  it("calcula score baseado em múltiplos fatores", async () => {
    const result = engine.calculate({
      ...baseOpportunity,
      priority: "HIGH",
      knownValue: 2500,
      hasSuggestion: true,
      hasOutbound: false,
    });
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(typeof result.score).toBe("number");
  });

  it("calcula score baseado em múltiplos fatores", async () => {
    const result = engine.calculate({
      ...baseOpportunity,
      priority: "HIGH",
      knownValue: 2500,
      hasSuggestion: true,
      hasOutbound: false,
    });
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(typeof result.score).toBe("number");
  });
});
