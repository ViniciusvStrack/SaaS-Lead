import { BadRequestException, Controller, Get, Headers, Inject, Query } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import { AuthorizationService } from "../auth/authorization.service.js";
import { readSessionToken, SessionService } from "../auth/session.service.js";
import { ProductMetricsService, type ProductMetricLead, type ProductMetricSuggestion, type ProductMetricUsage } from "./product-metrics.service.js";

@Controller("analytics")
export class AnalyticsController {
  constructor(
    @Inject("ANALYTICS_DATABASE") private readonly database: DatabaseClient,
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(AuthorizationService) private readonly authorization: AuthorizationService,
    @Inject(ProductMetricsService) private readonly metrics: ProductMetricsService,
  ) {}

  @Get("product-metrics")
  async productMetrics(@Headers("cookie") cookie?: string, @Query("from") fromValue?: string, @Query("to") toValue?: string) {
    const session = await this.sessions.requireSession(readSessionToken(cookie));
    this.authorization.require("organization.read", session);
    const from = parseDate(fromValue, "from");
    const to = parseDate(toValue, "to");
    if (from >= to) throw new BadRequestException("invalid metrics period");
    const organizationId = session.organizationId;
    const [leads, suggestions, usage] = await Promise.all([
      this.database.opportunity.findMany({ where: { organizationId, detectedAt: { gte: from, lt: to } }, select: { organizationId: true, detectedAt: true, status: true } }),
      this.database.aISuggestion.findMany({ where: { organizationId, createdAt: { gte: from, lt: to } }, select: { organizationId: true, status: true } }),
      this.database.usageRecord.findMany({ where: { organizationId, occurredAt: { gte: from, lt: to } }, select: { organizationId: true, metric: true, quantity: true } }),
    ]);
    const safeLeads: ProductMetricLead[] = leads.map((row) => ({ organizationId: row.organizationId, createdAt: row.detectedAt, status: normalizeLeadStatus(row.status) }));
    const safeSuggestions: ProductMetricSuggestion[] = suggestions.map((row) => ({ organizationId: row.organizationId, status: normalizeSuggestionStatus(row.status) }));
    const plan = await this.database.subscription.findFirst({ where: { organizationId }, select: { plan: { select: { code: true } } }, orderBy: { createdAt: "desc" } });
    const safeUsage: ProductMetricUsage[] = usage.map((row) => ({ organizationId: row.organizationId, planCode: plan?.plan.code ?? "unknown", metric: normalizeMetric(row.metric), quantity: row.quantity }));
    return this.metrics.summarizeDatabase({ organizationId, from, to, leads: safeLeads, suggestions: safeSuggestions, usage: safeUsage });
  }
}

function parseDate(value: string | undefined, field: string): Date {
  if (!value) throw new BadRequestException(`${field} is required`);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new BadRequestException(`invalid ${field}`);
  return date;
}

function normalizeLeadStatus(value: string): ProductMetricLead["status"] { return value === "WON" || value === "LOST" ? value : "OPEN"; }
function normalizeSuggestionStatus(value: string): ProductMetricSuggestion["status"] { return value === "APPROVED" || value === "SENT" || value === "REJECTED" ? value : "DRAFT"; }
function normalizeMetric(value: string): ProductMetricUsage["metric"] {
  if (value === "ai.tokens" || value === "whatsapp.messages" || value === "telephony.seconds" || value === "billing.operations") return value;
  throw new BadRequestException("unsupported analytics metric");
}
