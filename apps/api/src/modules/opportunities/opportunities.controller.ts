import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Query, Get, HttpCode, Post, Headers, Inject, NotFoundException, Param, ParseUUIDPipe, UnauthorizedException } from "@nestjs/common";
import type { DatabaseClient } from "@saas-lead/database";
import { AuthorizationService } from "../auth/authorization.service.js";
import { SessionService } from "../auth/session.service.js";
import { PrismaOpportunityRead } from "./prisma-opportunity.read.js";

import { clearReturn, parseReturn, uuid } from "./return-input.js";

const reasons = ["PRICE","TIMING","COMPETITOR","DELAY","FIT","NO_REPLY"];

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
  async list(@Headers("cookie") cookie?: string, @Query("after") after?: string) {
    const context = await this.context(cookie);
    this.authorization.require("conversation.read", context);
    const page = await this.opportunities.list(context.organizationId, after === undefined ? undefined : uuid(after));
    if (!page) throw new NotFoundException("Page unavailable");
    return page;
  }

  @Post("search")
  @HttpCode(200)
  async search(@Body() body:unknown, @Headers("cookie") cookie?:string) {
    const context = await this.context(cookie);
    this.authorization.require("conversation.read", context);
    if (!body || typeof body !== "object" || Array.isArray(body) ||
      !("query" in body) || typeof body.query !== "string" || body.query.length>100 ||
      !("status" in body) || typeof body.status !== "string" ||
      !["OPEN","IN_PROGRESS","WON","LOST","ALL"].includes(body.status)) throw new BadRequestException("Invalid search");
    const query = body.query.trim();
    if ((query || body.status==="ALL") && query.length<2) throw new BadRequestException("Search too short");
    const after = "after" in body ? uuid(body.after) : undefined;
    const page = await this.opportunities.search(context.organizationId,query,body.status,after);
    if (!page) throw new NotFoundException("Page unavailable");
    return page;
  }

  @Get("results")
  async results(@Headers("cookie") cookie?: string) {
    const context = await this.context(cookie);
    this.authorization.require("conversation.read", context);
    const { organizationId } = context;
    const active = { organizationId, status: { in: ["OPEN", "IN_PROGRESS"] } };
    const now = new Date();
    const deals = this.database.opportunity;
    const totals = deals.groupBy({ by: ["status"], where: { organizationId }, _count: { _all: true } });
    const [groups, amounts, overdue, unscheduled, review, losses] = await this.database.$transaction([
      totals,
      deals.aggregate({
        where: { organizationId, status: "WON", wonValue: { gte: 0 } },
        _sum: { wonValue: true }, _count: { wonValue: true },
      }),
      deals.count({ where: { ...active, followUpAt: { lt: now } } }),
      deals.count({ where: { ...active, followUpAt: null } }),
      deals.findMany({
        where: active, take: 5,
        orderBy: [{ followUpAt: { sort: "asc", nulls: "last" } }, { detectedAt: "asc" }, { id: "asc" }],
        select: { id: true, followUpAt: true, conversation: { select: { contact: { select: { displayName: true } } } } },
      }),
      deals.findMany({
        where: {organizationId,status:"LOST"}, orderBy:[{updatedAt:"desc"},{id:"desc"}], take:100,
        select:{events:{where:{organizationId,type:"STATUS_CHANGED"},orderBy:[{occurredAt:"desc"},{id:"desc"}],take:1,select:{metadata:true}}}
      }),
    ], { isolationLevel: "RepeatableRead" });
    const counts = new Map<string,number>();
    for (const row of losses) {
      const meta = row.events[0]?.metadata;
      const code = meta && typeof meta === "object" && !Array.isArray(meta) && meta.status === "LOST" ? meta.lossReason : null;
      const label = typeof code === "string" && reasons.includes(code) ? code : "UNKNOWN";
      counts.set(label,(counts.get(label) ?? 0)+1);
    }
    const count = (status: string) => groups.find(row => row.status === status)?._count._all ?? 0;
    return {
      lossReasons: Array.from(counts,([code,count])=>({code,count})).sort((a,b)=>b.count-a.count),
      total: groups.reduce((sum, row) => sum + row._count._all, 0),
      won: count("WON"), lost: count("LOST"), active: count("OPEN") + count("IN_PROGRESS"),
      amount: amounts._sum.wonValue?.toFixed(2) ?? null, priced: amounts._count.wonValue,
      overdue, unscheduled,
      review: review.map(row => ({
        id: row.id, contactName: row.conversation.contact.displayName,
        timing: !row.followUpAt ? "missing" : row.followUpAt < now ? "late" : "scheduled",
      })),
    };
  }

  @Get("returns")
  async returns(@Query("opportunityId") opportunityId?: string, @Headers("cookie") cookie?: string) {
    const context = await this.context(cookie);
    this.authorization.require("conversation.read", context);
    const { organizationId, userId: viewerId, role } = context;
    const canDelegate = role === "OWNER" || role === "ADMIN";
    const id = opportunityId === undefined ? undefined : uuid(opportunityId);
    const rows = await this.database.opportunity.findMany({
      where: { organizationId, status: "OPEN", ...(id ? { id } : { followUpAt: { not: null } }) },
      select: {
        id: true, followUpVersion: true, followUpAt: true, followUpAssigneeId: true, followUpNote: true,
        conversation: { select: { contact: { select: { displayName: true, externalContactId: true } } } },
      },
      orderBy: [{ followUpAt: "asc" }, { id: "asc" }],
    });
    if (id && !rows.length) throw new NotFoundException("Open opportunity not found");
    const members = await this.database.organizationMember.findMany({
      where: { organizationId, status: "ACTIVE", user: { status: "ACTIVE" }, ...(canDelegate ? {} : { userId: { in: [viewerId, ...rows.flatMap(row => row.followUpAssigneeId ? [row.followUpAssigneeId] : [])] } }) },
      select: { userId: true, role: true, user: { select: { name: true } } },
    });
    const workload: Record<string,{pending:number; overdue:number}> = {};
    if (canDelegate && id) {
      const agents = members.filter(member => member.role === "AGENT").map(member => member.userId);
      for (const agent of agents) workload[agent] = {pending:0, overdue:0};
      const where = { organizationId, status:"OPEN", id:{not:id}, followUpAssigneeId:{in:agents} };
      const now = new Date();
      const pending = this.database.opportunity.groupBy({
        by:["followUpAssigneeId"], where:{...where,followUpAt:{not:null}}, _count:{_all:true}
      });
      const overdue = this.database.opportunity.groupBy({
        by:["followUpAssigneeId"], where:{...where,followUpAt:{lt:now}}, _count:{_all:true}
      });
      const [all, late] = await this.database.$transaction([pending, overdue], {isolationLevel:"RepeatableRead"});
      for (const row of all) if (row.followUpAssigneeId) workload[row.followUpAssigneeId]!.pending = row._count._all;
      for (const row of late) if (row.followUpAssigneeId) workload[row.followUpAssigneeId]!.overdue = row._count._all;
    }
    return {
      viewerId, canDelegate,
      ...(canDelegate && id ? {workload} : {}),
      ...(id ? { version: rows[0]!.followUpVersion } : {}),
      members: members.map(({ userId, user, role }) => ({ userId, name: user.name, ...(canDelegate && id ? {agent:role==="AGENT"} : {}) })),
      items: rows.flatMap((row) => {
        const { followUpAt, followUpAssigneeId, followUpNote } = row;
        if (!followUpAt || !followUpAssigneeId || !followUpNote) return [];
        const { contact } = row.conversation;
        return [{
          id: row.id, contactName: contact.displayName ?? contact.externalContactId,
          assigneeId: followUpAssigneeId, dueAt: followUpAt.toISOString(),
          note: followUpNote, version: row.followUpVersion,
        }];
      }),
    };
  }

  @Post(":id/return")
  @HttpCode(200)
  async saveReturn(@Param("id", new ParseUUIDPipe()) id: string, @Body() body: unknown, @Headers("cookie") cookie?: string) {
    const context = await this.context(cookie);
    this.authorization.require("message.approve", context);
    const { organizationId, userId, role } = context;
    const { expectedVersion, schedule } = parseReturn(body);
    return this.database.$transaction(async (tx) => {
      const where = { organizationId, id };
      const current = await tx.opportunity.findFirst({
        where, select: { status: true, followUpVersion: true, followUpAt: true, followUpAssigneeId: true },
      });
      if (!current) throw new NotFoundException("Opportunity not found");
      if (current.status !== "OPEN" || current.followUpVersion !== expectedVersion || (!schedule && !current.followUpAt)) {
        throw new ConflictException("Return unavailable or changed");
      }
      if (role !== "OWNER" && role !== "ADMIN" &&
          ((schedule && schedule.assigneeId !== userId) ||
           (current.followUpAssigneeId && current.followUpAssigneeId !== userId))) {
        throw new ForbiddenException("Cannot manage another member's return");
      }
      if (schedule) {
        const member = await tx.organizationMember.findFirst({
          where: { organizationId, userId: schedule.assigneeId, status: "ACTIVE", user: { status: "ACTIVE" } },
          select: { userId: true },
        });
        if (!member) throw new BadRequestException("Invalid assignee");
      }
      const changed = await tx.opportunity.updateMany({
        where: { ...where, status: "OPEN", followUpVersion: expectedVersion },
        data: schedule ? {
          followUpAt: schedule.dueAt, followUpNote: schedule.note, followUpAssigneeId: schedule.assigneeId,
          followUpVersion: { increment: 1 },
        } : clearReturn,
      });
      if (!changed.count) throw new ConflictException("Return changed");
      const version = expectedVersion + 1;
      await tx.opportunityEvent.create({
        data: {
          organizationId, opportunityId: id, type: schedule ? "RETURN_SCHEDULED" : "RETURN_COMPLETED",
          metadata: { actorUserId: userId, version, assigneeId: schedule ? schedule.assigneeId : current.followUpAssigneeId },
        },
      });
      return { id, version };
    });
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
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some(key => !["status","expectedStatus","lossReason","wonValue"].includes(key)) ||
        !("status" in body) || !("expectedStatus" in body)) {
      throw new BadRequestException("Expected status and expectedStatus");
    }
    const { status, expectedStatus } = body;
    const wonValue = "wonValue" in body ? body.wonValue : undefined;
    if (wonValue !== undefined && (status!=="WON" || typeof wonValue!=="string" || !/^\d{1,12}(\.\d{1,2})?$/.test(wonValue))) {
      throw new BadRequestException("Invalid closed amount");
    }
    const lossReason = "lossReason" in body ? body.lossReason : undefined;
    if (lossReason !== undefined && (status !== "LOST" || typeof lossReason !== "string" || !reasons.includes(lossReason))) {
      throw new BadRequestException("Invalid loss reason");
    }
    if (!isStatus(status) || !isStatus(expectedStatus) || (status === "OPEN") === (expectedStatus === "OPEN")) {
      throw new BadRequestException("Invalid opportunity transition");
    }

    return this.database.$transaction(async (tx) => {
      const where = { id, organizationId };
      const changed = await tx.opportunity.updateMany({
        where: { ...where, status: expectedStatus, ...(status==="OPEN" ? {
          conversation:{ contact:{ consentRecords:{none:{organizationId,channel:"WHATSAPP",status:"REVOKED"}} } }
        } : {}) },
        data: { status, wonValue: typeof wonValue==="string" ? wonValue : null, ...clearReturn },
      });
      if (!changed.count) {
        const existing = await tx.opportunity.findFirst({ where, select: { id: true } });
        if (!existing) throw new NotFoundException("Opportunity not found");
        throw new ConflictException("Opportunity status changed");
      }
      await tx.opportunityEvent.create({
        data: {
          organizationId, opportunityId: id, type: "STATUS_CHANGED",
          metadata: { actorUserId: userId, previousStatus: expectedStatus, status, ...(typeof wonValue==="string" ? {wonValue} : {}), ...(typeof lossReason==="string" ? {lossReason} : {}) },
        },
      });
      return { id, status };
    });
  }
}

function isStatus(value: unknown): value is "OPEN" | "WON" | "LOST" {
  return value === "OPEN" || value === "WON" || value === "LOST";
}
