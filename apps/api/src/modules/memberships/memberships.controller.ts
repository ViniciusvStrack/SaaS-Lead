import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Headers, Inject, Param, Post } from "@nestjs/common";
import { readSessionToken } from "../auth/session.service.js";
import type { SessionService } from "../auth/session.service.js";
import { InvitationService } from "./invitation.service.js";

type CreateInvitationBody = { email?: string; role?: "ADMIN" | "AGENT"; expiresAt?: string };

@Controller("memberships")
export class MembershipsController {
  constructor(@Inject(InvitationService) private readonly invitations: InvitationService, private readonly sessions: SessionService) {}

  @Post("invitations")
  async create(@Body() body: CreateInvitationBody, @Headers("cookie") cookie?: string) {
    const session = await this.sessions.requireSession(readSessionToken(cookie));
    if (session.role !== "OWNER" && session.role !== "ADMIN") throw new ForbiddenException("Membership invite requires OWNER or ADMIN");
    if (!body.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) throw new BadRequestException("A valid email is required");
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) throw new BadRequestException("expiresAt must be in the future");
    const token = await this.invitations.create({ email: body.email.toLowerCase(), organizationId: session.organizationId, role: body.role ?? "AGENT", expiresAt });
    return { accepted: true, ...(process.env.NODE_ENV !== "production" ? { invitationToken: token } : {}) };
  }

  @Get("invitations")
  async list(@Headers("cookie") cookie?: string) {
    const session = await this.sessions.requireSession(readSessionToken(cookie));
    if (session.role !== "OWNER" && session.role !== "ADMIN") throw new ForbiddenException("Membership read requires OWNER or ADMIN");
    return { invitations: await this.invitations.list(session.organizationId) };
  }

  @Delete("invitations/:email")
  async revoke(@Headers("cookie") cookie?: string, @Param("email") email?: string) {
    const session = await this.sessions.requireSession(readSessionToken(cookie));
    if (session.role !== "OWNER" && session.role !== "ADMIN") throw new ForbiddenException("Membership invite requires OWNER or ADMIN");
    if (!email) throw new BadRequestException("email is required");
    return { revoked: await this.invitations.revokeByEmail(session.organizationId, decodeURIComponent(email)) };
  }

  @Post("invitations/accept")
  async accept(@Body() body: { token?: string; userId?: string }, @Headers("cookie") cookie?: string) {
    if (!body.token) throw new BadRequestException("token is required");
    const session = await this.sessions.requireSession(readSessionToken(cookie));
    return this.invitations.accept(body.token, session.userId);
  }
}
