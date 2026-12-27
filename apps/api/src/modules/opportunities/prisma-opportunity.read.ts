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

  async search(organizationId:string,query:string,status:string,after?:string) {
    const escaped = query.replace(/[\\%_]/g, character => "\\" + character);
    const digits = /^[+\d\s().-]+$/.test(query) ? query.replace(/\D/g,"") : "";
    const filter = {
      organizationId, ...(status==="ALL"?{}:{status}),
      ...(query ? {conversation:{organizationId,contact:{organizationId,OR:[
        {displayName:{contains:escaped,mode:"insensitive" as const}},
        {externalContactId:{contains:digits.length>=2?digits:escaped,mode:"insensitive" as const}}
      ]}}} : {})
    };
    const anchor=after?await this.database.opportunity.findFirst({
      where:{...filter,id:after},select:{detectedAt:true,id:true}
    }):null;
    if(after && !anchor)return null;
    const rows=await this.database.opportunity.findMany({
      where:{...filter,...(anchor?{OR:[
        {detectedAt:{lt:anchor.detectedAt}},{detectedAt:anchor.detectedAt,id:{lt:anchor.id}}
      ]}:{})},
      orderBy:[{detectedAt:"desc"},{id:"desc"}],take:51,
      select:{id:true,status:true,detectedAt:true,conversation:{select:{contact:{select:{displayName:true,externalContactId:true}}}}}
    });
    return {
      items:rows.slice(0,50).map(({conversation,...row})=>({...row,
        contactName:conversation.contact.displayName??conversation.contact.externalContactId})),
      ...(rows.length>50?{nextCursor:rows[49]!.id}:{})
    };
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
  wonValue: { toString(): string } | null;
  knownValue: { toString(): string } | null;
  evidence: unknown;
  ruleVersion: string;
  detectedAt: Date;
  conversation: { contact: { displayName: string | null; externalContactId: string } };
  suggestions: Array<{ content: string; editedContent: string | null; status: string; createdAt: Date }>;
}) {
  const suggestion = row.status==="SUPPRESSED" ? undefined : row.suggestions[0];
  return {
    id: row.id,
    organizationId: row.organizationId,
    conversationId: row.conversationId,
    contactName: row.conversation.contact.displayName ?? row.conversation.contact.externalContactId,
    type: row.type,
    priority: row.priority,
    status: row.status,
    wonValue: row.status === "WON" ? row.wonValue?.toString() ?? null : null,
    knownValue: row.knownValue?.toString() ?? null,
    evidence: Array.isArray(row.evidence) ? row.evidence.filter((item): item is string => typeof item === "string") : [],
    ruleVersion: row.ruleVersion,
    detectedAt: row.detectedAt.toISOString(),
    suggestion: suggestion ? { content: suggestion.editedContent ?? suggestion.content, status: suggestion.status, createdAt: suggestion.createdAt.toISOString() } : null,
  };
}
