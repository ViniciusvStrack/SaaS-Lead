export type ProductMetricLead = {
  organizationId: string;
  createdAt: Date;
  status: "OPEN" | "WON" | "LOST";
};

export type ProductMetricSuggestion = {
  organizationId: string;
  status: "DRAFT" | "APPROVED" | "SENT" | "REJECTED";
};

export type ProductMetricUsage = {
  organizationId: string;
  planCode: string;
  metric: "ai.tokens" | "whatsapp.messages" | "telephony.seconds" | "billing.operations";
  quantity: number;
};

export type ProductMetricsInput = {
  organizationId: string;
  from: Date;
  to: Date;
  leads: readonly ProductMetricLead[];
  suggestions: readonly ProductMetricSuggestion[];
  usage: readonly ProductMetricUsage[];
};

export type ProductMetricsSummary = {
  period: { from: string; to: string };
  leads: { total: number; open: number; won: number; lost: number; conversionRate: number };
  suggestions: { total: number; approved: number; sent: number; rejected: number; approvalRate: number };
  usage: { planCode: string; byMetric: Record<ProductMetricUsage["metric"], number>; totalUnits: number };
};

const METRICS: readonly ProductMetricUsage["metric"][] = [
  "ai.tokens",
  "whatsapp.messages",
  "telephony.seconds",
  "billing.operations",
];

function requireOrganizationId(value: string): string {
  if (!value || value.length > 128 || /[\r\n]/.test(value)) throw new Error("organizationId is required");
  return value;
}

export class ProductMetricsService {
  summarize(input: ProductMetricsInput): ProductMetricsSummary {
    const organizationId = requireOrganizationId(input.organizationId);
    if (!(input.from instanceof Date) || Number.isNaN(input.from.getTime()) || !(input.to instanceof Date) || Number.isNaN(input.to.getTime()) || input.from >= input.to) {
      throw new Error("invalid metrics period");
    }

    const leads = input.leads.filter((lead) => lead.organizationId === organizationId && lead.createdAt >= input.from && lead.createdAt < input.to);
    const suggestions = input.suggestions.filter((suggestion) => suggestion.organizationId === organizationId);
    const usageRows = input.usage.filter((row) => row.organizationId === organizationId && Number.isFinite(row.quantity) && row.quantity >= 0);
    const byMetric = Object.fromEntries(METRICS.map((metric) => [metric, 0])) as Record<ProductMetricUsage["metric"], number>;
    for (const row of usageRows) byMetric[row.metric] += row.quantity;

    const won = leads.filter((lead) => lead.status === "WON").length;
    const approved = suggestions.filter((suggestion) => suggestion.status === "APPROVED" || suggestion.status === "SENT").length;
    const planCodes = [...new Set(usageRows.map((row) => row.planCode).filter((code) => code.length > 0))];
    if (planCodes.length > 1) throw new Error("metrics must use one plan per organization");
    const totalUnits = Object.values(byMetric).reduce((sum, quantity) => sum + quantity, 0);
    return {
      period: { from: input.from.toISOString(), to: input.to.toISOString() },
      leads: { total: leads.length, open: leads.filter((lead) => lead.status === "OPEN").length, won, lost: leads.filter((lead) => lead.status === "LOST").length, conversionRate: leads.length === 0 ? 0 : won / leads.length },
      suggestions: { total: suggestions.length, approved, sent: suggestions.filter((suggestion) => suggestion.status === "SENT").length, rejected: suggestions.filter((suggestion) => suggestion.status === "REJECTED").length, approvalRate: suggestions.length === 0 ? 0 : approved / suggestions.length },
      usage: { planCode: planCodes[0] ?? "unknown", byMetric, totalUnits },
    };
  }

  summarizeDatabase(input: ProductMetricsInput): ProductMetricsSummary {
    return this.summarize(input);
  }
}
