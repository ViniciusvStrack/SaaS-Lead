import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const UPSTREAM_TIMEOUT_MS = 10_000;
const UPSTREAM_ERROR = { message: "Billing service unavailable" };

async function safeUpstreamResponse(response: Response): Promise<NextResponse> {
  try {
    const body = await response.text();
    try {
      return NextResponse.json(JSON.parse(body) as unknown, { status: response.status });
    } catch {
      return NextResponse.json(UPSTREAM_ERROR, { status: 502 });
    }
  } catch {
    return NextResponse.json(UPSTREAM_ERROR, { status: 502 });
  }
}

export async function GET() {
  const baseUrl = process.env.API_BASE_URL;
  const session = (await cookies()).get("saas_lead_session")?.value;
  if (!baseUrl || !session) return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/subscriptions/usage`, { headers: { Cookie: `saas_lead_session=${encodeURIComponent(session)}` }, cache: "no-store", signal: controller.signal });
    return await safeUpstreamResponse(response);
  } catch {
    return NextResponse.json(UPSTREAM_ERROR, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
