import type { DatabaseClient } from "@saas-lead/database";

export class PrismaOpportunityRead {
  constructor(private readonly database: DatabaseClient) {}

  async list(organizationId: string, after?: string) {
    const anchor = after ? await this.database.opportunity.findFirst({
      where: { organizationId, id: after }, select: { id: true, detectedAt: true }
    }) : null;
    if (after && !anchor) return null;
    const rows = await this.database.opportunity.findMany({
      where: { organizationId, ...(anchor ? { OR: [
        { detectedAt: { lt: anchor.detectedAt } },
        { detectedAt: anchor.detectedAt, id: { lt: anchor.id } }
      ] } : {}) },
      include: { conversation: { include: { contact: true } }, suggestions: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: [{ detectedAt: "desc" }, { id: "desc" }],
      take: 51,
    });
    return { items: rows.slice(0,50).map(toView), ...(rows.length>50 ? {nextCursor: rows[49]!.id} : {}) };
  }

  async find(organizationId: string, id: string) {
    const row = await this.database.opportunity.findFirst({
      where: { id, organizationId },
      include: { conversation: { include: { contact: true } }, suggestions: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    return row ? toView(row) : undefined;
  }
}

function toView(row: {
  id: string;
  organizationId: string;
  conversationId: string;
  type: string;
  priority: string;
  status: string;
  knownValue: { toString(): string } | null;
  evidence: unknown;
  ruleVersion: string;
  detectedAt: Date;
  conversation: { contact: { displayName: string | null; externalContactId: string } };
  suggestions: Array<{ content: string; editedContent: string | null; status: string; createdAt: Date }>;
}) {
  const suggestion = row.suggestions[0];
  return {
    id: row.id,
    organizationId: row.organizationId,
    conversationId: row.conversationId,
    contactName: row.conversation.contact.displayName ?? row.conversation.contact.externalContactId,
    type: row.type,
    priority: row.priority,
    status: row.status,
    knownValue: row.knownValue?.toString() ?? null,
    evidence: Array.isArray(row.evidence) ? row.evidence.filter((item): item is string => typeof item === "string") : [],
    ruleVersion: row.ruleVersion,
    detectedAt: row.detectedAt.toISOString(),
    suggestion: suggestion ? { content: suggestion.editedContent ?? suggestion.content, status: suggestion.status, createdAt: suggestion.createdAt.toISOString() } : null,
  };
}
