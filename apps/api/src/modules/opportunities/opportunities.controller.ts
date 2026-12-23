import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, Post, Headers, Inject, NotFoundException, Param, ParseUUIDPipe, UnauthorizedException } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import { AuthorizationService } from "../auth/authorization.service.js";
import { SessionService } from "../auth/session.service.js";
import { PrismaOpportunityRead } from "./prisma-opportunity.read.js";

@Controller("opportunities")
export class OpportunitiesController {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(PrismaOpportunityRead) private readonly opportunities: PrismaOpportunityRead,
    @Inject("OPPORTUNITIES_DATABASE") private readonly database: DatabaseClient,
    @Inject(AuthorizationService) private readonly authorization: AuthorizationService,
  ) {}

  private async context(cookie: string | undefined) {
    const token = cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length);
    const session = await this.sessions.requireSession(token);
    const membership = await this.database.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: session.organizationId, userId: session.userId } },
      include: { organization: true, user: true },
    });
    if (!membership || membership.status !== "ACTIVE" || membership.organization.status !== "ACTIVE" || membership.user.status !== "ACTIVE") throw new UnauthorizedException("Authentication required");
    return { organizationId: membership.organizationId, userId: session.userId, role: membership.role };
  }

  @Get()
  async list(@Headers("cookie") cookie?: string) {
    return this.opportunities.list((await this.context(cookie)).organizationId);
  }

  @Get(":id")
  async find(@Param("id", new ParseUUIDPipe()) id: string, @Headers("cookie") cookie?: string) {
    const opportunity = await this.opportunities.find((await this.context(cookie)).organizationId, id);
    if (!opportunity) throw new NotFoundException("Opportunity not found");
    return opportunity;
  }

  @Post(":id/outcome")
  @HttpCode(200)
  async outcome(@Param("id", new ParseUUIDPipe()) id: string, @Body() body: unknown, @Headers("cookie") cookie?: string) {
    const context = await this.context(cookie);
    this.authorization.require("message.approve", context);
    const { organizationId, userId } = context;
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== 2 ||
        !("status" in body) || !("expectedStatus" in body)) {
      throw new BadRequestException("Expected status and expectedStatus");
    }
    const { status, expectedStatus } = body;
    if (!isStatus(status) || !isStatus(expectedStatus) || (status === "OPEN") === (expectedStatus === "OPEN")) {
      throw new BadRequestException("Invalid opportunity transition");
    }

    return this.database.$transaction(async (tx) => {
      const where = { id, organizationId };
      const changed = await tx.opportunity.updateMany({
        where: { ...where, status: expectedStatus },
        data: { status },
      });
      if (!changed.count) {
        const existing = await tx.opportunity.findFirst({ where, select: { id: true } });
        if (!existing) throw new NotFoundException("Opportunity not found");
        throw new ConflictException("Opportunity status changed");
      }
      await tx.opportunityEvent.create({
        data: {
          organizationId, opportunityId: id, type: "STATUS_CHANGED",
          metadata: { actorUserId: userId, previousStatus: expectedStatus, status },
        },
      });
      return { id, status };
    });
  }
}

function isStatus(value: unknown): value is "OPEN" | "WON" | "LOST" {
  return value === "OPEN" || value === "WON" || value === "LOST";
}
