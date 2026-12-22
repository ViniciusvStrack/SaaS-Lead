import { BadRequestException, Body, Controller, ForbiddenException, Get, Headers, Inject, Post, UnauthorizedException } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import { createTenantContext } from "@saas-lead/database";
import { SessionService } from "../auth/session.service.js";
import { AuthorizationService } from "../auth/authorization.service.js";

@Controller("whatsapp")
export class WhatsAppController {
  constructor(@Inject("WHATSAPP_DATABASE") private readonly database: DatabaseClient, @Inject(SessionService) private readonly sessions: SessionService, @Inject(AuthorizationService) private readonly authorization?: AuthorizationService) {}

  @Get("connections")
  async connections(@Headers("cookie") cookie?: string) {
    const organizationId = await this.organizationId(cookie);
    return this.database.whatsAppAccount.findMany({ where: { organizationId }, include: { numbers: { select: { id: true, externalNumberId: true, displayNumber: true, status: true } } }, orderBy: { createdAt: "desc" } });
  }

  @Post("connections")
  async connect(@Headers("cookie") cookie: string | undefined, @Body() body: { externalAccountId?: string; credentialReference?: string; externalNumberId?: string; displayNumber?: string }) {
    const session = await this.session(cookie); this.authorization?.require("whatsapp.manage", session); const organizationId = session.organizationId;
    for (const field of ["externalAccountId", "credentialReference", "externalNumberId"] as const) if (!body[field] || body[field]!.length > 200) throw new BadRequestException(`${field} is required`);
    return this.database.$transaction(async (database) => {
      const existingAccount = await database.whatsAppAccount.findUnique({ where: { externalAccountId: body.externalAccountId! }, select: { organizationId: true } });
      if (existingAccount && existingAccount.organizationId !== organizationId) throw new ForbiddenException("WhatsApp account belongs to another organization");
      const existingNumber = await database.whatsAppNumber.findUnique({ where: { externalNumberId: body.externalNumberId! }, select: { organizationId: true } });
      if (existingNumber && existingNumber.organizationId !== organizationId) throw new ForbiddenException("WhatsApp number belongs to another organization");
      const account = await database.whatsAppAccount.upsert({ where: { externalAccountId: body.externalAccountId! }, create: { organizationId, externalAccountId: body.externalAccountId!, credentialReference: body.credentialReference! }, update: { credentialReference: body.credentialReference!, status: "ACTIVE" } });
      // organizationId is deliberately included in the number create path and never
      // appears in update: an existing external number can only be reactivated by
      // its current owner, never reassigned by a reconnect request.
      const number = await database.whatsAppNumber.upsert({ where: { externalNumberId: body.externalNumberId! }, create: { organizationId, accountId: account.id, externalNumberId: body.externalNumberId!, ...(body.displayNumber ? { displayNumber: body.displayNumber } : {}) }, update: { accountId: account.id, ...(body.displayNumber ? { displayNumber: body.displayNumber } : {}), status: "ACTIVE" } });
      return { accountId: account.id, numberId: number.id, status: "ACTIVE" };
    });
  }

  private async organizationId(cookie?: string): Promise<string> {
    const token = cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length);
    const session = await this.sessions.requireSession(token);
    const membership = await this.database.organizationMember.findUnique({ where: { organizationId_userId: { organizationId: session.organizationId, userId: session.userId } }, select: { status: true, organizationId: true } });
    if (!membership || membership.status !== "ACTIVE") throw new UnauthorizedException("Authentication required");
    return createTenantContext(session).organizationId;
  }
  private async session(cookie?: string) { const token = cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length); return this.sessions.requireSession(token); }
}
