import { Module, type OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { AuthModule } from "../auth/auth.module.js";
import { TelephonyService } from "./telephony.service.js";
import { TelephonyController } from "./telephony.controller.js";
import { MetaCloudProvider } from "../whatsapp/meta-cloud-provider.js";

@Module({
  imports: [AuthModule],
  controllers: [TelephonyController],
  providers: [
    { provide: "TELEPHONY_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: TelephonyService, useFactory: (database: DatabaseClient) => new TelephonyService(database, new MetaCloudProvider(database, process.env.META_ACCESS_TOKEN ?? "")) },
  ],
  exports: [TelephonyService],
})
export class TelephonyModule implements OnModuleDestroy {
  constructor(@Inject("TELEPHONY_DATABASE") private readonly database: DatabaseClient) {}
  async onModuleDestroy(): Promise<void> { await this.database.$disconnect(); }
}

import { Inject } from "@nestjs/common";
