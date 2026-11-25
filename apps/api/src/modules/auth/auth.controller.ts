import { Body, Controller, Get, Headers, Post } from "@nestjs/common";
import type { LoginService } from "./login.service.js";
import type { SessionService } from "./session.service.js";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly login: LoginService,
    private readonly sessions: SessionService,
  ) {}

  @Get("session")
  getSession(@Headers("cookie") cookie?: string) {
    return this.sessions.requireSession(this.readSessionToken(cookie));
  }

  @Post("request-link")
  async requestLink(@Body() body: { email?: string }) {
    const verificationToken = await this.login.requestLink(body.email);
    return {
      accepted: true,
      ...(process.env.NODE_ENV !== "production" && verificationToken ? { verificationToken } : {}),
    };
  }

  @Post("verify")
  verify(@Body() body: { token?: string }) {
    return this.login.verify(body.token);
  }

  private readSessionToken(cookie?: string): string | undefined {
    return cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("saas_lead_session="))?.slice("saas_lead_session=".length);
  }
}
