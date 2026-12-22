import { PolicyEngine, type PolicyInput, type PriorityLevel } from "@saas-lead/policy";

export interface DailyReportRow { id: string; title: string; detectedAt: Date; knownValue: number | null; policy: PolicyInput; status: string; }
export interface DailyReportOutbound { status: string; createdAt: Date; }
export interface DailyReportRepository { opportunities(organizationId: string): Promise<DailyReportRow[]>; outbounds(organizationId: string): Promise<DailyReportOutbound[]>; }
export interface DailyReport { date: string; organizationId: string; totalOpportunities: number; newOpportunities: number; approvedOutbounds: number; sentOutbounds: number; blockedOutbounds: number; totalValue: number; topOpportunities: Array<{ id: string; title: string; score: number; level: PriorityLevel; status: string; knownValue?: number }>; }

export class DailyReportService {
  constructor(private readonly repository: DailyReportRepository, private readonly policy = new PolicyEngine()) {}

  async generate(organizationId: string, date: Date): Promise<DailyReport> {
    const [opportunities, outbounds] = await Promise.all([this.repository.opportunities(organizationId), this.repository.outbounds(organizationId)]);
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    const decisions = opportunities.map((row) => ({ row, decision: this.policy.evaluate(row.policy) }));
    const top = decisions.sort((a, b) => b.decision.score - a.decision.score).slice(0, 5).map(({ row, decision }) => ({ id: row.id, title: row.title, score: decision.score, level: decision.level, status: row.status, ...(row.knownValue === null ? {} : { knownValue: row.knownValue }) }));
    return { date: start.toISOString().slice(0, 10), organizationId, totalOpportunities: opportunities.length, newOpportunities: opportunities.filter((row) => row.detectedAt >= start && row.detectedAt < end).length, approvedOutbounds: outbounds.filter((row) => row.status === "APPROVED" && row.createdAt >= start && row.createdAt < end).length, sentOutbounds: outbounds.filter((row) => row.status === "SENT" && row.createdAt >= start && row.createdAt < end).length, blockedOutbounds: outbounds.filter((row) => row.status === "BLOCKED" && row.createdAt >= start && row.createdAt < end).length, totalValue: opportunities.reduce((sum, row) => sum + (row.knownValue ?? 0), 0), topOpportunities: top };
  }
}
