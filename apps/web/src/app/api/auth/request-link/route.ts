import { destination, nextCookie } from "../destination";
import { NextResponse } from "next/server";
import { requestLoginLink } from "../../../../lib/auth-api";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const email = form?.get("email");
  if (!form || typeof email !== "string" || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.redirect(new URL("/login?error=email", request.url), 303);
  try {
    const result = await requestLoginLink(email);
    const next = destination(form.get("next"));
    const redirect = (url: URL) => {
      const response = NextResponse.redirect(url, 303);
      response.cookies.set(nextCookie, next, { path: "/api/auth/verify", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 900 });
      return response;
    };
    if (process.env.NODE_ENV === "development" && result.verificationToken) {
      const verifyUrl = new URL("/api/auth/verify", request.url);
      verifyUrl.searchParams.set("token", result.verificationToken);
      return redirect(verifyUrl);
    }
    return redirect(new URL("/login?sent=1", request.url));
  } catch {
    return NextResponse.redirect(new URL("/login?error=service", request.url), 303);
  }
}
