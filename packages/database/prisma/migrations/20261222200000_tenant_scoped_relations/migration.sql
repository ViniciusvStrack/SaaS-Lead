-- Tenant-scoped foreign keys.
-- The validation block makes this migration fail closed if legacy data already
-- contains a cross-organization relation instead of silently changing ownership.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "WhatsAppNumber" n JOIN "WhatsAppAccount" a ON a.id = n."accountId" WHERE n."organizationId" <> a."organizationId")
    OR EXISTS (SELECT 1 FROM "WebhookEvent" w JOIN "WhatsAppNumber" n ON n.id = w."numberId" WHERE w."organizationId" <> n."organizationId")
    OR EXISTS (SELECT 1 FROM "Conversation" c JOIN "Contact" ct ON ct.id = c."contactId" WHERE c."organizationId" <> ct."organizationId")
    OR EXISTS (SELECT 1 FROM "Conversation" c JOIN "WhatsAppNumber" n ON n.id = c."numberId" WHERE c."organizationId" <> n."organizationId")
    OR EXISTS (SELECT 1 FROM "AIAnalysis" a JOIN "Conversation" c ON c.id = a."conversationId" WHERE a."organizationId" <> c."organizationId")
    OR EXISTS (SELECT 1 FROM "Opportunity" o JOIN "Conversation" c ON c.id = o."conversationId" WHERE o."organizationId" <> c."organizationId")
    OR EXISTS (SELECT 1 FROM "OpportunityEvent" e JOIN "Opportunity" o ON o.id = e."opportunityId" WHERE e."organizationId" <> o."organizationId")
    OR EXISTS (SELECT 1 FROM "ConsentRecord" r JOIN "Contact" c ON c.id = r."contactId" WHERE r."organizationId" <> c."organizationId")
    OR EXISTS (SELECT 1 FROM "AISuggestion" s JOIN "Opportunity" o ON o.id = s."opportunityId" WHERE s."organizationId" <> o."organizationId")
    OR EXISTS (SELECT 1 FROM "OutboundMessage" m JOIN "Conversation" c ON c.id = m."conversationId" WHERE m."organizationId" <> c."organizationId")
    OR EXISTS (SELECT 1 FROM "OutboundMessage" m JOIN "Opportunity" o ON o.id = m."opportunityId" WHERE m."opportunityId" IS NOT NULL AND m."organizationId" <> o."organizationId")
    OR EXISTS (SELECT 1 FROM "PolicyDecision" p JOIN "OutboundMessage" m ON m.id = p."outboundMessageId" WHERE p."outboundMessageId" IS NOT NULL AND p."organizationId" <> m."organizationId")
    OR EXISTS (SELECT 1 FROM "OutboundMessageEvent" e JOIN "OutboundMessage" m ON m.id = e."outboundMessageId" WHERE e."organizationId" <> m."organizationId")
    OR EXISTS (SELECT 1 FROM "Message" m JOIN "Conversation" c ON c.id = m."conversationId" WHERE m."organizationId" <> c."organizationId") THEN
    RAISE EXCEPTION 'tenant constraint migration blocked: cross-organization relations exist';
  END IF;
END $$;

CREATE UNIQUE INDEX "Contact_id_organizationId_key" ON "Contact" ("id", "organizationId");
CREATE UNIQUE INDEX "Conversation_id_organizationId_key" ON "Conversation" ("id", "organizationId");
CREATE UNIQUE INDEX "Opportunity_id_organizationId_key" ON "Opportunity" ("id", "organizationId");
CREATE UNIQUE INDEX "OutboundMessage_id_organizationId_key" ON "OutboundMessage" ("id", "organizationId");

ALTER TABLE "WebhookEvent" DROP CONSTRAINT IF EXISTS "WebhookEvent_numberId_fkey";
ALTER TABLE "WebhookEvent" ADD CONSTRAINT "WebhookEvent_numberId_organizationId_fkey" FOREIGN KEY ("numberId", "organizationId") REFERENCES "WhatsAppNumber" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conversation" DROP CONSTRAINT IF EXISTS "Conversation_contactId_fkey";
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_contactId_organizationId_fkey" FOREIGN KEY ("contactId", "organizationId") REFERENCES "Contact" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Conversation" DROP CONSTRAINT IF EXISTS "Conversation_numberId_fkey";
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_numberId_organizationId_fkey" FOREIGN KEY ("numberId", "organizationId") REFERENCES "WhatsAppNumber" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AIAnalysis" DROP CONSTRAINT IF EXISTS "AIAnalysis_conversationId_fkey";
ALTER TABLE "AIAnalysis" ADD CONSTRAINT "AIAnalysis_conversationId_organizationId_fkey" FOREIGN KEY ("conversationId", "organizationId") REFERENCES "Conversation" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Opportunity" DROP CONSTRAINT IF EXISTS "Opportunity_conversationId_fkey";
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_conversationId_organizationId_fkey" FOREIGN KEY ("conversationId", "organizationId") REFERENCES "Conversation" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OpportunityEvent" DROP CONSTRAINT IF EXISTS "OpportunityEvent_opportunityId_fkey";
ALTER TABLE "OpportunityEvent" ADD CONSTRAINT "OpportunityEvent_opportunityId_organizationId_fkey" FOREIGN KEY ("opportunityId", "organizationId") REFERENCES "Opportunity" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ConsentRecord" DROP CONSTRAINT IF EXISTS "ConsentRecord_contactId_fkey";
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_contactId_organizationId_fkey" FOREIGN KEY ("contactId", "organizationId") REFERENCES "Contact" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AISuggestion" DROP CONSTRAINT IF EXISTS "AISuggestion_opportunityId_fkey";
ALTER TABLE "AISuggestion" ADD CONSTRAINT "AISuggestion_opportunityId_organizationId_fkey" FOREIGN KEY ("opportunityId", "organizationId") REFERENCES "Opportunity" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutboundMessage" DROP CONSTRAINT IF EXISTS "OutboundMessage_conversationId_fkey";
ALTER TABLE "OutboundMessage" ADD CONSTRAINT "OutboundMessage_conversationId_organizationId_fkey" FOREIGN KEY ("conversationId", "organizationId") REFERENCES "Conversation" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutboundMessage" DROP CONSTRAINT IF EXISTS "OutboundMessage_opportunityId_fkey";
ALTER TABLE "OutboundMessage" ADD CONSTRAINT "OutboundMessage_opportunityId_organizationId_fkey" FOREIGN KEY ("opportunityId", "organizationId") REFERENCES "Opportunity" ("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PolicyDecision" DROP CONSTRAINT IF EXISTS "PolicyDecision_outboundMessageId_fkey";
ALTER TABLE "PolicyDecision" ADD CONSTRAINT "PolicyDecision_outboundMessageId_organizationId_fkey" FOREIGN KEY ("outboundMessageId", "organizationId") REFERENCES "OutboundMessage" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutboundMessageEvent" DROP CONSTRAINT IF EXISTS "OutboundMessageEvent_outboundMessageId_fkey";
ALTER TABLE "OutboundMessageEvent" ADD CONSTRAINT "OutboundMessageEvent_outboundMessageId_organizationId_fkey" FOREIGN KEY ("outboundMessageId", "organizationId") REFERENCES "OutboundMessage" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" DROP CONSTRAINT IF EXISTS "Message_conversationId_fkey";
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_organizationId_fkey" FOREIGN KEY ("conversationId", "organizationId") REFERENCES "Conversation" ("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;
