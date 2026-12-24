import type { DatabaseClient } from "@saas-lead/database";
import { serviceInsights } from "./service-insights.js";
import { BadRequestException, Body, Controller, ForbiddenException, Get, Headers, Inject, Param, Put } from "@nestjs/common";
import { createTenantContext } from "@saas-lead/database";

import type { BusinessSettingsUpdate } from "./organization.repository.js";
import type { OrganizationsService } from "./organizations.service.js";
import { readSessionToken, SessionService } from "../auth/session.service.js";
import { AuthorizationService } from "../auth/authorization.service.js";

@Controller("organizations")
export class OrganizationsController {
  constructor(
    @Inject("ORGANIZATIONS_SERVICE") private readonly organizations: OrganizationsService,
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(AuthorizationService) private readonly authorization: AuthorizationService,
    @Inject("ORGANIZATIONS_DATABASE") private readonly database?: DatabaseClient,
  ) {}

  @Get("current/service-insights")
  async insights(@Headers("cookie") cookie?:string) {
    const session=await this.sessions.requireSession(this.readSessionToken(cookie));
    this.authorization.require("organization.read",session);
    if(!this.database) throw new ForbiddenException();
    return serviceInsights(this.database,session.organizationId);
  }

  @Get("current/settings")
  async getCurrentSettings(@Headers("cookie") cookie?: string) {
    const session = await this.sessions.requireSession(this.readSessionToken(cookie));
    this.authorization.require("organization.read", session);
    return this.organizations.getSettings(createTenantContext(session), session.organizationId);
  }

  @Put("current/settings")
  async updateCurrentSettings(@Body() body: BusinessSettingsUpdate, @Headers("cookie") cookie?: string) {
    const session = await this.sessions.requireSession(this.readSessionToken(cookie));
    this.authorization.require("organization.update", session);
    return this.organizations.updateSettings(createTenantContext(session), session.organizationId, this.toUpdate(body));
  }

  @Get(":organizationId/settings")
  async getSettings(
    @Param("organizationId") organizationId: string,
    @Headers("cookie") cookie?: string,
  ) {
    const session = await this.requireOrganizationSession(cookie, organizationId);
    this.authorization.require("organization.read", session, { type: "organization", organizationId });
    return this.organizations.getSettings(
      createTenantContext(session),
      organizationId,
    );
  }

  @Put(":organizationId/settings")
  async updateSettings(
    @Param("organizationId") organizationId: string,
    @Body() body: BusinessSettingsUpdate & { organizationId?: string },
    @Headers("cookie") cookie?: string,
  ) {
    const session = await this.requireOrganizationSession(cookie, organizationId);
    this.authorization.require("organization.update", session, { type: "organization", organizationId });
    const update = this.toUpdate(body);
    return this.organizations.updateSettings(
      createTenantContext(session),
      organizationId,
      update,
    );
  }

  private async requireOrganizationSession(cookie: string | undefined, organizationId: string) {
    const session = await this.sessions.requireSession(this.readSessionToken(cookie));
    if (session.organizationId !== organizationId) throw new ForbiddenException("Organization access denied");
    return session;
  }

  private toUpdate(body: BusinessSettingsUpdate): BusinessSettingsUpdate {
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new BadRequestException("Invalid profile");
    for (const field of ["allowedClaims","commercialPolicies","goals"] as const) {
      const list=body[field];
      if (list!==undefined && (!Array.isArray(list)||list.length>8||
        list.some(value=>typeof value!=="string"||!value.trim()||value.length>180||/[\r\n]/.test(value)))) {
        throw new BadRequestException("Invalid commercial profile");
      }
    }
    for (const field of ["name", "industry", "tone", "description", "timezone"] as const) {
      const value = body[field];
      if (value !== undefined && (typeof value !== "string" || value.length > 500)) throw new BadRequestException(`${field} must be a string with at most 500 characters`);
    }
    if (body.timezone !== undefined && !/^[A-Za-z_]+\/[A-Za-z_]+$/.test(body.timezone)) throw new BadRequestException("Invalid timezone");
    if (body.businessHours !== undefined) {
      if (!Array.isArray(body.businessHours) || body.businessHours.length > 7) throw new BadRequestException("Invalid business hours");
      for (const period of body.businessHours) {
        if (!period || typeof period.day !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(period.opensAt) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(period.closesAt) || period.opensAt >= period.closesAt) {
          throw new BadRequestException("Invalid business hours");
        }
      }
    }
    if (body.allowDiscounts !== undefined && typeof body.allowDiscounts !== "boolean") throw new BadRequestException("allowDiscounts must be boolean");
    return {
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.industry !== undefined ? { industry: body.industry } : {}),
      ...(body.tone !== undefined ? { tone: body.tone } : {}),
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.timezone !== undefined ? { timezone: body.timezone } : {}),
      ...(body.businessHours !== undefined ? { businessHours: body.businessHours } : {}),
      ...(body.allowDiscounts !== undefined ? { allowDiscounts: body.allowDiscounts } : {}),
      ...(body.allowedClaims !== undefined ? { allowedClaims: body.allowedClaims } : {}),
      ...(body.commercialPolicies !== undefined ? { commercialPolicies: body.commercialPolicies } : {}),
      ...(body.goals !== undefined ? { goals: body.goals } : {}),
    };
  }

  private readSessionToken(cookie?: string): string | undefined {
    return readSessionToken(cookie);
  }
}
