import { Body, Controller, Get, Headers, Inject, Post, Res } from "@nestjs/common";
import { LoginService } from "./login.service.js";
import { buildSessionCookie, readSessionToken } from "./session.service.js";
import { SessionService } from "./session.service.js";

@Controller("auth")
export class AuthController {
  constructor(
    @Inject(LoginService) private readonly login: LoginService,
    @Inject(SessionService) private readonly sessions: SessionService,
  ) {}

  @Get("session")
  getSession(@Headers("cookie") cookie?: string) {
    return this.sessions.requireSession(readSessionToken(cookie));
  }

  @Post("request-link")
  async requestLink(@Body() body: { email?: string }) {
    const verificationToken = await this.login.requestLink(body.email);
    return {
      accepted: true,
      ...(process.env.NODE_ENV === "development" && verificationToken ? { verificationToken } : {}),
    };
  }

  @Post("verify")
  async verify(@Body() body: { token?: string }, @Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    const result = await this.login.verify(body.token);
    response.setHeader("Set-Cookie", buildSessionCookie(result.sessionToken, process.env.NODE_ENV === "production"));
    return { expiresAt: result.expiresAt };
  }

  @Post("logout")
  async logout(@Headers("cookie") cookie: string | undefined, @Res({ passthrough: true }) response: { setHeader(name: string, value: string): void }) {
    const token = readSessionToken(cookie);
    await this.sessions.requireSession(token);
    await this.sessions.revoke(token);
    response.setHeader("Set-Cookie", "saas_lead_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax");
    return { loggedOut: true };
  }

}
