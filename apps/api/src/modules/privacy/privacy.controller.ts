import { Body, Controller, Get, Headers, Inject, Param, Post } from "@nestjs/common";
import { createTenantContext } from "@saas-lead/database";
import { readSessionToken, SessionService } from "../auth/session.service.js";
import { PrivacyService } from "./privacy.service.js";
interface DeletionBody { requestKey: string; subjectId: string; subjectType?: string; legalHoldReason?: string; }
interface CompletionBody { confirmation?: string; }
@Controller("privacy") export class PrivacyController {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(PrivacyService) private readonly privacy: PrivacyService,
  ) {}
  private async tenant(cookie?: string) { const session = await this.sessions.requireSession(readSessionToken(cookie)); return createTenantContext(session); }
  @Get("export/:subjectId") async export(@Headers("cookie") c: string | undefined, @Param("subjectId") s: string) { return this.privacy.exportSubject(await this.tenant(c), s); }
  @Post("deletions") async request(@Headers("cookie") c: string | undefined, @Body() b: DeletionBody) { return this.privacy.requestDeletion(await this.tenant(c), b); }
  @Get("deletions/:id") async get(@Headers("cookie") c: string | undefined, @Param("id") id: string) { return this.privacy.getRequest(await this.tenant(c), id); }
  @Post("deletions/:id/complete") async complete(@Headers("cookie") c: string | undefined, @Param("id") id: string, @Body() b: CompletionBody) { return this.privacy.processDeletion(await this.tenant(c), id, b?.confirmation); }
}
