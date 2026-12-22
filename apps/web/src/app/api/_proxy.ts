import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const SESSION_COOKIE = "saas_lead_session";
const UPSTREAM_TIMEOUT_MS = 8_000;

export async function sessionOrUnauthorized() {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!process.env.API_BASE_URL || !session?.trim()) return { response: NextResponse.json({ message: "Authentication required" }, { status: 401 }) };
  return { baseUrl: process.env.API_BASE_URL.replace(/\/$/, ""), session };
}

export async function forwardJson(input: { baseUrl: string; session: string; path: string; method: string; body?: string; contentType?: string | undefined }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetch(`${input.baseUrl}${input.path}`, {
      method: input.method,
      headers: {
        Cookie: `${SESSION_COOKIE}=${encodeURIComponent(input.session)}`,
        ...(input.body !== undefined ? { "Content-Type": input.contentType || "application/json" } : {}),
      },
      ...(input.body !== undefined ? { body: input.body } : {}),
      cache: "no-store",
      signal: controller.signal,
    });
    const body = await response.text();
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    try {
      const parsed = JSON.parse(body) as unknown;
      return NextResponse.json(parsed, { status: response.status });
    } catch {
      if (contentType.includes("json") || (response.status >= 200 && response.status < 300)) {
        return NextResponse.json({ message: "Upstream service returned an invalid response" }, { status: 502 });
      }
    }
    return NextResponse.json({ message: "Upstream service request failed" }, { status: response.status >= 400 && response.status < 500 ? response.status : 502 });
  } catch {
    return NextResponse.json({ message: "Upstream service unavailable" }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
