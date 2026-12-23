import { destination, nextCookie } from "../destination";
import { type NextRequest, NextResponse } from "next/server";
import { verifyLoginToken } from "../../../../lib/auth-api";

export async function GET(request: NextRequest) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token) return NextResponse.redirect(new URL("/login?error=link", request.url), 303);
  try {
    const session = await verifyLoginToken(token);
    const response = NextResponse.redirect(new URL(destination(request.cookies.get(nextCookie)?.value), request.url), 303);
    response.cookies.set(nextCookie, "", { path: "/api/auth/verify", maxAge: 0 });
    response.cookies.set("saas_lead_session", session.sessionToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: new Date(session.expiresAt), maxAge: Math.max(0, Math.floor((new Date(session.expiresAt).getTime() - Date.now()) / 1000)) });
    return response;
  } catch {
    return NextResponse.redirect(new URL("/login?error=link", request.url), 303);
  }
}
