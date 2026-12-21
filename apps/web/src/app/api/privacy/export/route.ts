import { cookies } from "next/headers";
import { NextResponse } from "next/server";

async function proxy() {
  const baseUrl = process.env.API_BASE_URL;
  const session = (await cookies()).get("saas_lead_session")?.value;
  if (!baseUrl || !session) return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/privacy/export`, { method: "POST", headers: { Cookie: `saas_lead_session=${encodeURIComponent(session)}` }, cache: "no-store" });
    const body = await response.text();
    try { return NextResponse.json(JSON.parse(body) as unknown, { status: response.status }); } catch { return NextResponse.json({ message: "Privacy service unavailable" }, { status: 502 }); }
  } catch { return NextResponse.json({ message: "Privacy service unavailable" }, { status: 502 }); }
}
export const POST = proxy;
