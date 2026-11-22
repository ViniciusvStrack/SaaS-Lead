import {Body,Controller,Get,Headers,Inject,Put} from "@nestjs/common";
import type {BusinessSettingsUpdate} from "@saas-lead/contracts";
import {createTenantContext} from "@saas-lead/database";
import {BusinessSettingsService} from "./business-settings.service.js";
import {SessionService} from "../auth/session.service.js";

@Controller("business-settings")
export class BusinessSettingsController{
  constructor(@Inject(BusinessSettingsService) private readonly service:BusinessSettingsService, private readonly sessions:SessionService){}
  @Get() async get(@Headers("cookie") cookie?:string){return this.service.get(await this.tenant(cookie));}
  @Put() async update(@Headers("cookie") cookie:string|undefined,@Body() body:BusinessSettingsUpdate){return this.service.update(await this.tenant(cookie),body);}
  private async tenant(cookie:string|undefined){const token=cookie?.split(";").map((part)=>part.trim()).find((part)=>part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length);const session=await this.sessions.requireSession(token);return createTenantContext(session);}
}
