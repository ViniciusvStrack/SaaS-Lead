import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { NormalizeInboundProcessor } from "../src/processors/normalize-inbound.processor.js";
import { PrismaConversationStore } from "../src/processors/prisma-conversation.store.js";
import { databaseTestUrl } from "./support/integration-env.js";

const databaseUrl = databaseTestUrl();
const integration = databaseUrl ? describe : describe.skip;
if (!databaseUrl) console.info("[integration] skipped PrismaConversationStore: TEST_DATABASE_URL is not set");
const organizationId = randomUUID();
const otherOrganizationId = randomUUID();
const numberId = randomUUID();
const webhookEventId = randomUUID();

integration("PrismaConversationStore", () => {
  let database: DatabaseClient;
  const configuredDatabaseUrl = databaseUrl;
  if (!configuredDatabaseUrl) return;

  beforeAll(async () => {
    database = createDatabaseClient(configuredDatabaseUrl);
    await database.organization.createMany({ data: [
      { id: organizationId, name: "System tenant", slug: `system-${organizationId}` },
      { id: otherOrganizationId, name: "Other tenant", slug: `other-${otherOrganizationId}` },
    ] });
    const accountId = randomUUID();
    await database.whatsAppAccount.create({ data: { id: accountId, organizationId, externalAccountId: `waba-${organizationId}`, credentialReference: "vault://meta/system" } });
    await database.whatsAppNumber.create({ data: { id: numberId, organizationId, accountId, externalNumberId: `phone-${organizationId}` } });
    await database.webhookEvent.create({ data: {
      id: webhookEventId,
      organizationId,
      numberId,
      externalId: `wamid-${organizationId}`,
      payload: { entry: [{ changes: [{ value: { contacts: [{ wa_id: "5511999999999", profile: { name: "Cliente" } }], messages: [{ id: `wamid-${organizationId}`, from: "5511999999999", timestamp: "1790852400", text: { body: "Quero retomar a proposta" }, type: "text" }] } }] }] },
    } });
  });

  afterAll(async () => {
    await database.organization.deleteMany({ where: { id: { in: [organizationId, otherOrganizationId] } } });
    await database.$disconnect();
  });

  it("persists one contact, conversation and message when a job is redelivered", async () => {
    const processor = new NormalizeInboundProcessor(new PrismaConversationStore(database));

    const first = await processor.process({ webhookEventId, organizationId });
    const repeated = await processor.process({ webhookEventId, organizationId });

    expect(repeated).toEqual(first);
    await expect(database.contact.count({ where: { organizationId } })).resolves.toBe(1);
    await expect(database.conversation.count({ where: { organizationId } })).resolves.toBe(1);
    await expect(database.message.count({ where: { organizationId } })).resolves.toBe(1);
    await expect(database.webhookEvent.findUnique({ where: { id: webhookEventId }, select: { status: true, attempts: true } })).resolves.toEqual({ status: "PROCESSED", attempts: 2 });
  });

  it("suppresses active follow-ups once on repeated STOP and preserves wins",async()=>{
    const processor = new NormalizeInboundProcessor(new PrismaConversationStore(database));
    await processor.process({webhookEventId,organizationId});
    const conversation=await database.conversation.findFirstOrThrow({where:{organizationId}});
    const base={organizationId,conversationId:conversation.id,priority:"HIGH",type:"QUOTE_ABANDONED",ruleVersion:"test",evidence:[]};
    const open=await database.opportunity.create({data:{...base,deduplicationKey:"open",followUpAt:new Date(),followUpAssigneeId:randomUUID(),followUpNote:"call"}});
    await database.opportunity.create({data:{...base,deduplicationKey:"won",status:"WON"}});
    const externalId=randomUUID();
    const stop=await database.webhookEvent.create({data:{organizationId,numberId,externalId,payload:{
      entry:[{changes:[{value:{messages:[{id:"other",from:"another",timestamp:"1790852409",type:"text",text:{body:"Comprar"}},{id:externalId,from:"5511999999999",timestamp:"1790852390",type:"text",text:{body:"STOP"}}]}}]}]
    }}});
    for(let i=0;i<2;i++) expect(await processor.process({webhookEventId:stop.id,organizationId})).toMatchObject({skipAnalysis:true,lastMessageBody:"Quero retomar a proposta"});
    expect(await database.consentRecord.count({where:{organizationId,status:"REVOKED"}})).toBe(1);
    expect(await database.opportunity.findUnique({where:{id:open.id}})).toMatchObject({status:"SUPPRESSED",followUpAt:null,followUpNote:null,followUpVersion:1});
    expect(await database.opportunityEvent.count({where:{organizationId,type:"CONTACT_OPTED_OUT"}})).toBe(1);
    expect(await database.opportunity.count({where:{organizationId,status:"WON"}})).toBe(1);
  });

  it("does not load a webhook through another tenant", async () => {
    const store = new PrismaConversationStore(database);

    await expect(store.loadWebhookForTenant(webhookEventId, otherOrganizationId)).resolves.toBeUndefined();
  });
});
