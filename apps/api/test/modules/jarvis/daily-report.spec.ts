import { describe, expect, it } from "vitest";
import { DailyReportService } from "../../../src/modules/jarvis/daily-report.js";
import type { DatabaseClient } from "@saas-lead/database";

interface DatabaseMock {
  opportunity: {
    findMany: (args: any) => Promise<Array<Record<string, unknown>>>;
    count: (args: any) => Promise<number>;
  };
  outboundMessage: {
    findMany: (args: any) => Promise<Array<Record<string, unknown>>>;
  };
}

function makeDatabase(overrides: Partial<DatabaseMock> = {}) {
  const db: DatabaseMock = {
    opportunity: {
      findMany: overrides.opportunity?.findFirst
        ? overrides.opportunity.findFirst
        : (overrides.opportunity?.findMany ?? (async () => [])),
      count: overrides.opportunity?.count ?? (async () => 0),
    },
    outboundMessage: {
      findMany: overrides.outboundMessage?.findMany ?? (async () => []),
    },
  };
  return { db };
}

describe("DailyReportService", () => {
  const service = new DailyReportService({} as unknown as DatabaseClient);

  const baseDate = "2026-12-10";

  it("deve gerar relatório diário com dados vazios quando não há oportunidades", async () => {
    const { db } = makeDatabase();
    const service = new DailyReportService(db as unknown as DatabaseClient);

    const result = await service.generate("org-a", baseDate);

    expect(result.date).toBe(baseDate);
    expect(result.organizationId).toBe("org-a");
    expect(result.totalOpportunities).toBe(0);
    expect(result.newOpportunities).toBe(0);
    expect(result.approvedOutbounds).toBe(0);
    expect(result.sentOutbounds).toBe(0);
    expect(result.blockedOutbounds).toBe(0);
    expect(result.totalValue).toBe(0);
    expect(result.topOpportunities).toHaveLength(0);
  });

  it("deve incluir oportunidades detectadas hoje", async () => {
    const { db } = makeDatabase({
      opportunity: {
        findMany: async () => [{
          id: "opp-1",
          title: "Oportunidade teste",
          type: "COMPANY_NO_RESPONSE",
          priority: "HIGH",
          status: "OPEN",
          knownValue: 5000,
          createdAt: new Date("2026-12-10T10:00:00Z"),
          outboundMessages: [],
        }],
        count: async () => 1,
      },
    });
    const service = new DailyReportService(db as unknown as DatabaseClient);

    const result = await service.generate("org-a", baseDate);

    expect(result.totalOpportunities).toBe(1);
    expect(result.newOpportunities).toBe(1);
    expect(result.totalValue).toBe(5000);
    expect(result.topOpportunities).toHaveLength(1);
    expect(result.topOpportunities[0]?.id).toBe("opp-1");
  });

  it("deve ordenar oportunidades por prioridade no topOpportunities", async () => {
    const { db } = makeDatabase({
      opportunity: {
        findMany: async () => [
          { id: "opp-1", type: "LOW", priority: "LOW", status: "OPEN", knownValue: 100, createdAt: new Date("2026-12-10T10:00:00Z"), outboundMessages: [] },
          { id: "opp-2", type: "HIGH", priority: "HIGH", status: "OPEN", knownValue: 5000, createdAt: new Date("2026-12-10T11:00:00Z"), outboundMessages: [] },
        ],
        count: async () => 2,
      },
    });
    const service = new DailyReportService(db as unknown as DatabaseClient);

    const result = await service.generate("org-a", baseDate);

    expect(result.topOpportunities).toHaveLength(2);
    expect(result.topOpportunities[0].id).toBe("opp-2");
    expect(result.topOpportunities[1].id).toBe("opp-1");
  });
});
