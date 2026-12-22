import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migrationPath = resolve(
  process.cwd(),
  "prisma/migrations/20261222200000_tenant_scoped_relations/migration.sql",
);

describe("tenant-scoped relation migration", () => {
  it("fails closed before adding composite foreign keys", async () => {
    const sql = await readFile(migrationPath, "utf8");

    expect(sql).toContain("RAISE EXCEPTION 'tenant constraint migration blocked");
    const whatsappOwnershipMigration = await readFile(
      resolve(
        process.cwd(),
        "prisma/migrations/20261222170000_whatsapp_ownership_constraints/migration.sql",
      ),
      "utf8",
    );
    expect(whatsappOwnershipMigration).toContain("WhatsAppNumber_accountId_organizationId_fkey");
    expect(sql).toContain("Conversation_contactId_organizationId_fkey");
    expect(sql).toContain("Opportunity_conversationId_organizationId_fkey");
    expect(sql).toContain("OutboundMessage_conversationId_organizationId_fkey");
    expect(sql).toContain("PolicyDecision_outboundMessageId_organizationId_fkey");
  });

  it("does not use a tenant-blind foreign key for critical relations", async () => {
    const sql = await readFile(migrationPath, "utf8");
    const criticalTables = [
      "WhatsAppNumber",
      "Conversation",
      "Opportunity",
      "OpportunityEvent",
      "ConsentRecord",
      "AISuggestion",
      "OutboundMessage",
      "PolicyDecision",
      "OutboundMessageEvent",
      "Message",
    ];

    for (const table of criticalTables) {
      expect(sql).not.toMatch(
        new RegExp(
          `ALTER TABLE "${table}" ADD CONSTRAINT "[^"]+_fkey" FOREIGN KEY \\("[^,]+"\\)`,
          "u",
        ),
      );
    }
  });
});
