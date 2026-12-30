import { requestsStop } from "./stop-request.js";
import type { DatabaseClient } from "@saas-lead/database";
import type { ConversationSnapshot, InboundMessageEvent, OrganizationId } from "@saas-lead/contracts";
import type { ConversationStore, StoredInboundWebhook } from "./normalize-inbound.processor.js";

type MetaPayload = {
  entry?: Array<{ changes?: Array<{ value?: {
    metadata?: {phone_number_id?:string};
    contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
    messages?: Array<{ id?: string; from?: string; timestamp?: string; type?: string; text?: { body?: string } }>;
  } }> }>;
};

export class PrismaConversationStore implements ConversationStore {
  constructor(private readonly database: DatabaseClient) {}

  async loadWebhookForTenant(webhookEventId: string, organizationId: string): Promise<StoredInboundWebhook | undefined> {
    const webhook = await this.database.webhookEvent.findFirst({ where: { id: webhookEventId, organizationId }, include:{number:{select:{externalNumberId:true}}} });
    if (!webhook) return undefined;
    const parsed = parseInboundPayload(webhook.payload,webhook.externalId,webhook.number.externalNumberId);
    if (!parsed) throw new Error("Unsupported inbound webhook payload");
    await this.database.webhookEvent.update({ where: { id: webhook.id }, data: { attempts: { increment: 1 } } });
    return { id: webhook.id, organizationId: webhook.organizationId, phoneNumberId: webhook.numberId, senderId: parsed.senderId, ...(parsed.senderName ? { senderName: parsed.senderName } : {}), messageId: parsed.messageId, body: parsed.body, occurredAt: parsed.occurredAt };
  }

  async applyInboundAtomically(event: InboundMessageEvent): Promise<ConversationSnapshot> {
    return this.database.$transaction(async (transaction) => {
      const duplicate = await transaction.message.findUnique({ where: { organizationId_externalMessageId: { organizationId: event.organizationId, externalMessageId: event.externalMessageId } } });
      if (duplicate) {
        await transaction.webhookEvent.update({ where: { id: event.webhookEventId }, data: { status: "PROCESSED", processedAt: new Date() } });
        const existing = await transaction.conversation.findUniqueOrThrow({ where: { id: duplicate.conversationId } });
        return toSnapshot(existing);
      }

      const contact = await transaction.contact.upsert({
        where: { organizationId_externalContactId: { organizationId: event.organizationId, externalContactId: event.externalContactId } },
        create: { organizationId: event.organizationId, externalContactId: event.externalContactId, ...(event.contactName ? { displayName: event.contactName } : {}) },
        update: event.contactName ? { displayName: event.contactName } : {},
      });
      let conversation = await transaction.conversation.upsert({
        where: { organizationId_numberId_contactId: { organizationId: event.organizationId, numberId: event.phoneNumberId, contactId: contact.id } },
        create: { organizationId: event.organizationId, numberId: event.phoneNumberId, contactId: contact.id, lastMessageBody: event.body, lastMessageAt: event.occurredAt },
        update: {},
      });
      await transaction.message.create({ data: { organizationId: event.organizationId, conversationId: conversation.id, webhookEventId: event.webhookEventId, externalMessageId: event.externalMessageId, direction: "INBOUND", body: event.body, occurredAt: event.occurredAt } });
      if (requestsStop(event.body)) {
        const organizationId = event.organizationId;
        const contactId = contact.id;
        await transaction.consentRecord.create({data:{
          organizationId, contactId, channel:"WHATSAPP", status:"REVOKED", source:"INBOUND_STOP",
          capturedAt:event.occurredAt, revokedAt:event.occurredAt
        }});
        const targets = await transaction.opportunity.findMany({
          where:{organizationId,conversation:{organizationId,contactId},status:{in:["OPEN","IN_PROGRESS"]}},
          select:{id:true}
        });
        if(targets.length) {
          await transaction.opportunity.updateMany({
            where:{organizationId,id:{in:targets.map(row=>row.id)},status:{in:["OPEN","IN_PROGRESS"]}},
            data:{status:"SUPPRESSED",followUpAt:null,followUpNote:null,followUpAssigneeId:null,followUpVersion:{increment:1}}
          });
          await transaction.opportunityEvent.createMany({data:targets.map(row=>({
            organizationId,opportunityId:row.id,type:"CONTACT_OPTED_OUT"
          }))});
        }
      }
      if (!conversation.lastMessageAt || event.occurredAt >= conversation.lastMessageAt) {
        conversation = await transaction.conversation.update({ where: { id: conversation.id }, data: { lastMessageBody: event.body, lastMessageAt: event.occurredAt } });
      }
      await transaction.webhookEvent.update({ where: { id: event.webhookEventId }, data: { status: "PROCESSED", processedAt: new Date() } });
      return toSnapshot(conversation);
    }, { isolationLevel: "Serializable" });
  }
}

function parseInboundPayload(payload: unknown, externalId:string, numberId:string) {
  const entries=(payload as MetaPayload)?.entry ?? [];
  for(const entry of entries) for(const change of entry.changes??[]){
    const value=change.value;
    if(!value || (value.metadata?.phone_number_id && value.metadata.phone_number_id!==numberId))continue;
    const message=value.messages?.find(item=>item.id===externalId);
    if(!message)continue;
    const senderId=message.from;
    const body=message.type==="text"?message.text?.body:undefined;
    const occurredAt=new Date(Number(message.timestamp)*1000);
    if(typeof senderId!=="string" || !senderId || typeof body!=="string" || !body || !Number.isFinite(occurredAt.getTime()))return undefined;
    const contact=value.contacts?.find(item=>item.wa_id===senderId);
    return {messageId:externalId,senderId,senderName:contact?.profile?.name,body,occurredAt};
  }
  return undefined;
}

function toSnapshot(conversation: { id: string; organizationId: string; contactId: string; lastMessageBody: string | null; lastMessageAt: Date | null }): ConversationSnapshot {
  if (!conversation.lastMessageBody || !conversation.lastMessageAt) throw new Error("Conversation snapshot is incomplete");
  return { conversationId: conversation.id, organizationId: conversation.organizationId as OrganizationId, contactId: conversation.contactId, lastMessageBody: conversation.lastMessageBody, lastMessageAt: conversation.lastMessageAt };
}
