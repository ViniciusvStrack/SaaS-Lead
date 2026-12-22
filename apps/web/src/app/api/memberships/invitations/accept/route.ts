import { forwardJson, sessionOrUnauthorized } from "../../../_proxy";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!process.env.API_BASE_URL) return NextResponse.json({ message: "Upstream service unavailable" }, { status: 503 });
  const auth = await sessionOrUnauthorized();
  if (auth.response) return auth.response;
  return forwardJson({ baseUrl: auth.baseUrl, session: auth.session, path: "/memberships/invitations/accept", method: "POST", body: await request.text(), contentType: request.headers.get("content-type") ?? undefined });
}
