import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const schemaPath = resolve(process.cwd(), "prisma/schema.prisma");
const migrationPath = resolve(process.cwd(), "prisma/migrations/20261222200000_tenant_scoped_relations/migration.sql");
const relations = [
  ["WebhookEvent", "numberId", "WhatsAppNumber"], ["Conversation", "contactId", "Contact"],
  ["Conversation", "numberId", "WhatsAppNumber"], ["AIAnalysis", "conversationId", "Conversation"],
  ["Opportunity", "conversationId", "Conversation"], ["OpportunityEvent", "opportunityId", "Opportunity"],
  ["ConsentRecord", "contactId", "Contact"], ["AISuggestion", "opportunityId", "Opportunity"],
  ["OutboundMessage", "conversationId", "Conversation"], ["OutboundMessage", "opportunityId", "Opportunity"],
  ["PolicyDecision", "outboundMessageId", "OutboundMessage"], ["OutboundMessageEvent", "outboundMessageId", "OutboundMessage"],
  ["Message", "conversationId", "Conversation"],
] as const;

describe("tenant-scoped migration harness", () => {
  it("keeps critical Prisma relations tenant-scoped", async () => {
    const schema = await readFile(schemaPath, "utf8");
    for (const [model, field] of relations) {
      const block = schema.match(new RegExp(`model ${model} \\{([\\s\\S]*?)\\n\\}`, "u"))?.[1];
      expect(block, `${model} must exist`).toBeTruthy();
      expect(block, `${model}.${field} must include organizationId`).toMatch(
        new RegExp(`fields: \\[(?:${field}, organizationId|organizationId, ${field})\\]`, "u"),
      );
    }
  });

  it("preflights every relation before creating composite foreign keys", async () => {
    const sql = await readFile(migrationPath, "utf8");
    const preflight = sql.slice(0, sql.indexOf("CREATE UNIQUE INDEX"));
    for (const [model, field, target] of relations) {
      expect(preflight, `${model}.${field} preflight missing`).toContain(`FROM \"${model}\"`);
      expect(preflight).toContain(`JOIN \"${target}\"`);
      expect(preflight).toContain(`\"organizationId\"`);
    }
  });

  it("creates composite foreign keys for every critical relation", async () => {
    const sql = await readFile(migrationPath, "utf8");
    for (const [model, field] of relations) {
      const constraint = `${model}_${field}_organizationId_fkey`;
      expect(sql, `${constraint} missing`).toContain(`\"${constraint}\"`);
      expect(sql).toContain(`FOREIGN KEY (\"${field}\", \"organizationId\")`);
    }
  });

  it("requires an explicit forward-only rollback runbook", async () => {
    const runbook = await readFile(resolve(process.cwd(), "../../docs/security/tenant-scoped-migration-runbook.md"), "utf8");
    expect(runbook).toContain("forward-only");
    expect(runbook).toContain("backup");
    expect(runbook).toContain("cross-tenant");
    expect(runbook).toContain("ROLLBACK_BLOCKED");
    expect(runbook).not.toMatch(/DROP CONSTRAINT[\s\S]*tenant-scoped/u);
  });
});
