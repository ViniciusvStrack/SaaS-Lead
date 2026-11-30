import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const PROXY_TIMEOUT_MS = 8000;

export async function POST(request: Request) {
  const baseUrl = process.env.API_BASE_URL;
  const session = (await cookies()).get("saas_lead_session")?.value;
  if (!baseUrl || !session) return NextResponse.json({ message: "Authentication required" }, { status: 401 });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/subscriptions/authorize`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: `saas_lead_session=${encodeURIComponent(session)}` },
      body: await request.text(),
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return new NextResponse(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof DOMException && error.name === "AbortError") {
      return NextResponse.json({ message: "Upstream request timed out" }, { status: 502 });
    }
    return NextResponse.json({ message: "Upstream request failed" }, { status: 502 });
  }
}
