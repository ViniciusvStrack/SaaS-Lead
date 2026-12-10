import { Module, type OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { AuditDecisionService } from "./audit-decision.service.js";

@Module({
  providers: [
    { provide: "AUDIT_DECISION_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: AuditDecisionService, useFactory: (database: DatabaseClient) => new AuditDecisionService(database), inject: ["AUDIT_DECISION_DATABASE"] },
  ],
  exports: [AuditDecisionService],
})
export class AuditDecisionModule implements OnModuleDestroy {
  constructor(@Inject("AUDIT_DECISION_DATABASE") private readonly database: DatabaseClient) {}
  async onModuleDestroy(): Promise<void> { await this.database.$disconnect(); }
}

import { Inject } from "@nestjs/common";
