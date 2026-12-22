import { Inject, Module, type OnModuleDestroy } from "@nestjs/common";
import { createDatabaseClient, type DatabaseClient } from "@saas-lead/database";
import { AuthController } from "./auth.controller.js";
import { LoginService } from "./login.service.js";
import { PrismaSessionStore } from "./prisma-session.store.js";
import { SessionService, type SessionMembershipValidator, type SessionRecord } from "./session.service.js";
import { AuthorizationService } from "./authorization.service.js";

@Module({
  controllers: [AuthController],
  providers: [
    AuthorizationService,
    { provide: "AUTH_DATABASE", useFactory: () => createDatabaseClient(process.env.DATABASE_URL ?? "") },
    { provide: PrismaSessionStore, useFactory: (database: DatabaseClient) => new PrismaSessionStore(database), inject: ["AUTH_DATABASE"] },
    { provide: SessionService, useFactory: (store: PrismaSessionStore, database: DatabaseClient) => new SessionService(store, undefined, {
      async validate(session: Omit<SessionRecord, "tokenHash">) {
        const membership = await database.organizationMember.findUnique({
          where: { organizationId_userId: { organizationId: session.organizationId, userId: session.userId } },
          include: { user: true, organization: true },
        });
        if (!membership || membership.status !== "ACTIVE" || membership.user.status !== "ACTIVE" || membership.organization.status !== "ACTIVE") return undefined;
        return { ...session, role: membership.role };
      },
    } satisfies SessionMembershipValidator), inject: [PrismaSessionStore, "AUTH_DATABASE"] },
    { provide: LoginService, useFactory: (database: DatabaseClient, sessions: SessionService) => new LoginService(database, sessions), inject: ["AUTH_DATABASE", SessionService] },
  ],
  exports: [SessionService, AuthorizationService],
})
export class AuthModule implements OnModuleDestroy {
  constructor(@Inject("AUTH_DATABASE") private readonly database: DatabaseClient) {}
  async onModuleDestroy(): Promise<void> { await this.database.$disconnect(); }
}
