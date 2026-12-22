import { describe, expect, it } from "vitest";
import { DailyReportService, type DailyReportRepository } from "../src/modules/jarvis/daily-report.service.js";

const policy = { consentStatus: "GRANTED" as const, optedOut: false, withinCustomerCareWindow: true, templateStatus: "APPROVED" as const, cooldownSatisfied: true, accountActive: true, actorCanApprove: true, contentHash: "same", approvedContentHash: "same" };
describe("DailyReportService", () => {
  it("returns zeroed metrics without data", async () => {
    const repository: DailyReportRepository = { opportunities: async () => [], outbounds: async () => [] };
    await expect(new DailyReportService(repository).generate("org-a", new Date("2026-12-21T12:00:00Z"))).resolves.toMatchObject({ totalOpportunities: 0, newOpportunities: 0, totalValue: 0, topOpportunities: [] });
  });
  it("counts today's outbounds and keeps five highest scored opportunities", async () => {
    const opportunities = Array.from({ length: 6 }, (_, index) => ({ id: `opp-${index}`, title: `Lead ${index}`, detectedAt: new Date("2026-12-21T10:00:00Z"), knownValue: index * 100, policy, status: "OPEN" }));
    const repository: DailyReportRepository = { opportunities: async () => opportunities, outbounds: async () => [{ status: "APPROVED", createdAt: new Date("2026-12-21T09:00:00Z") }, { status: "SENT", createdAt: new Date("2026-12-21T09:00:00Z") }, { status: "BLOCKED", createdAt: new Date("2026-12-20T09:00:00Z") }] };
    const report = await new DailyReportService(repository).generate("org-a", new Date("2026-12-21T12:00:00Z"));
    expect(report).toMatchObject({ totalOpportunities: 6, newOpportunities: 6, approvedOutbounds: 1, sentOutbounds: 1, blockedOutbounds: 0, totalValue: 1500 });
    expect(report.topOpportunities).toHaveLength(5);
    expect(report.topOpportunities[0]?.id).toBe("opp-0");
  });
});
