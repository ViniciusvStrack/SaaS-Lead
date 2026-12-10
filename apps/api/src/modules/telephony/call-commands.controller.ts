import {
  Body,
  Controller,
  Headers,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { SessionService } from "../auth/session.service.js";
import { CallCommandsService } from "./call-commands.service.js";

@Controller("telephony/calls/:callId/command")
export class CallCommandsController {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(CallCommandsService) private readonly commands: CallCommandsService,
  ) {}

  private async tenant(cookie: string | undefined): Promise<{ organizationId: string; userId: string; role: string }> {
    const token = cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length);
    const session = await this.sessions.requireSession(token);
    return {
      organizationId: session.organizationId,
      userId: session.userId,
      role: session.role,
    };
  }

  @Post(":command")
  async executeCommand(
    @Headers("cookie") cookie: string | undefined,
    @Param("callId", new ParseUUIDPipe()) callId: string,
    @Body() body: { command: string; notes?: string; transferTo?: string },
  ) {
    const tenant = await this.tenant(cookie);
    return this.commands.executeCommand({
      callId,
      command: body.command as "HOLD" | "UNHOLD" | "MUTE" | "UNMUTE" | "TRANSFER" | "HANGUP" | "NOTES",
      notes: body.notes,
      transferTo: body.transferTo,
    });
  }

  @Get(":callId/status")
  async getCallStatus(
    @Headers("cookie") cookie: string | undefined,
    @Param("callId", new ParseUUIDPipe()) callId: string,
  ) {
    const tenant = await this.tenant(cookie);
    return this.commands.getCallStatus(callId);
  }
}
