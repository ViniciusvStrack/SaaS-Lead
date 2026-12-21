import { Module } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";

import { InvitationService, PrismaInvitationStore } from "./invitation.service.js";

@Module({
  providers: [
    { provide: "MEMBERSHIPS_DATABASE", useFactory: (): DatabaseClient => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: "INVITATION_STORE", useFactory: (database: DatabaseClient) => new PrismaInvitationStore(database), inject: ["MEMBERSHIPS_DATABASE"] },
    InvitationService,
  ],
  exports: [InvitationService],
})
export class MembershipsModule {}
