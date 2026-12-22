import type { DatabaseClient } from "@saas-lead/database";
import type { DailyReportRepository } from "./daily-report.service.js";
import type { PolicyInput } from "@saas-lead/policy";
const safePolicy: PolicyInput = { consentStatus: "UNKNOWN", optedOut: false, withinCustomerCareWindow: false, templateStatus: "PENDING", cooldownSatisfied: false, accountActive: true, actorCanApprove: false, contentHash: "", approvedContentHash: "" };
export class PrismaDailyReportRepository implements DailyReportRepository {
  constructor(private readonly database: DatabaseClient) {}
  async opportunities(organizationId: string) { const rows = await this.database.opportunity.findMany({ where: { organizationId }, orderBy: { detectedAt: "desc" }, take: 100 }); return rows.map((row) => ({ id: row.id, title: `${row.type} (${row.priority})`, detectedAt: row.detectedAt, knownValue: row.knownValue ? Number(row.knownValue.toString()) : null, policy: safePolicy, status: row.status })); }
  async outbounds(organizationId: string) { const rows = await this.database.outboundMessage.findMany({ where: { organizationId }, select: { status: true, createdAt: true }, take: 500 }); return rows; }
}
