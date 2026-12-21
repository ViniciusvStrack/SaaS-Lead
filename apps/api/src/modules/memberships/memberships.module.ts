import { Module } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";

import { InvitationService, PrismaInvitationStore } from "./invitation.service.js";
import { MembershipsController } from "./memberships.controller.js";
import { AuthModule } from "../auth/auth.module.js";

@Module({
  imports: [AuthModule],
  providers: [
    { provide: "MEMBERSHIPS_DATABASE", useFactory: (): DatabaseClient => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: "INVITATION_STORE", useFactory: (database: DatabaseClient) => new PrismaInvitationStore(database), inject: ["MEMBERSHIPS_DATABASE"] },
    { provide: "INVITATION_NOW", useValue: () => new Date() },
    InvitationService,
  ],
  controllers: [MembershipsController],
  exports: [InvitationService],
})
export class MembershipsModule {}
