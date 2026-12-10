import { Module, type OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { ConfirmationService } from "./confirmation.service.js";

@Module({
  providers: [
    { provide: "CONFIRMATION_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: ConfirmationService, useFactory: (database: DatabaseClient) => new ConfirmationService(database), inject: ["CONFIRMATION_DATABASE"] },
  ],
  exports: [ConfirmationService],
})
export class ApprovalModule implements OnModuleDestroy {
  constructor(@Inject("CONFIRMATION_DATABASE") private readonly database: DatabaseClient) {}
  async onModuleDestroy(): Promise<void> { await this.database.$disconnect(); }
}

import { Inject } from "@nestjs/common";
