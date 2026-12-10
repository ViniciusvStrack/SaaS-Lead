import type { DatabaseClient } from "@saas-lead/database";
import { PriorityEngine } from "./priority-engine.js";

export interface DailyReport {
  date: string;
  organizationId: string;
  totalOpportunities: number;
  newOpportunities: number;
  approvedOutbounds: number;
  sentOutbounds: number;
  blockedOutbounds: number;
  totalValue: number;
  topOpportunities: Array<{
    id: string;
    title: string;
    score: number;
    level: string;
    status: string;
    knownValue?: number;
  }>;
}

export class DailyReportService {
  constructor(private readonly database: DatabaseClient) {}

  async generate(organizationId: string, date: string): Promise<DailyReport> {
    const startOfDay = new Date(`${date}T00:00:00Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    const [opportunities, outbounds] = await Promise.all([
      this.database.opportunity.findMany({
        where: {
          organizationId,
          detectedAt: { gte: startOfDay, lte: endOfDay },
        },
        orderBy: { detectedAt: "desc" },
      }),
      this.database.outboundMessage.findMany({
        where: {
          organizationId,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
      }),
    ]);

    const newOpportunities = opportunities.length;
    const totalOpportunities = await this.database.opportunity.count({
      where: { organizationId },
    });

    const approvedOutbounds = outbounds.filter(o => o.status === "APPROVED").length;
    const sentOutbounds = outbounds.filter(o => o.status === "SENT").length;
    const blockedOutbounds = outbounds.filter(o => o.status === "BLOCKED").length;

    const totalValue = opportunities.reduce((sum, o) => sum + (o.knownValue || 0), 0);

    // Obter top oportunidades com score de prioridade
    const priorityEngine = new PriorityEngine();
    const topOpportunities = opportunities
      .map(opp => {
        const score = priorityEngine.calculate({
          id: opp.id,
          organizationId: opp.organizationId,
          opportunityId: opp.id,
          type: opp.type,
          priority: opp.priority,
          status: opp.status,
          knownValue: opp.knownValue,
          detectedAt: opp.detectedAt,
          hasSuggestion: !!opp.suggestionId,
          hasOutbound: !!opp.outboundMessages?.length,
          cooldownActive: false,
        });

        return {
          id: opp.id,
          title: `${opp.type} - ${opp.priority}`,
          score: score.score,
          level: score.level,
          status: score.status,
          knownValue: opp.knownValue,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return {
      date,
      organizationId,
      totalOpportunities,
      newOpportunities,
      approvedOutbounds,
      sentOutbounds,
      blockedOutbounds,
      totalValue,
      topOpportunities,
    };
  }
}
