import { COMMERCIAL_PLANS } from "@saas-lead/contracts";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const UPSTREAM_TIMEOUT_MS = 10_000;
const UPSTREAM_ERROR = { message: "Billing service unavailable" };
const INVALID_REQUEST = { message: "Invalid subscription request" };
const VALID_PLAN_CODES = new Set<string>(COMMERCIAL_PLANS.map(plan => plan.code));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const baseUrl = process.env.API_BASE_URL;
  const session = (await cookies()).get("saas_lead_session")?.value;
  if (!baseUrl || !session) return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  let requestBody: unknown;
  try {
    requestBody = JSON.parse(await request.text()) as unknown;
  } catch {
    return NextResponse.json(INVALID_REQUEST, { status: 400 });
  }
  if (!isRecord(requestBody) || typeof requestBody.planCode !== "string" || !VALID_PLAN_CODES.has(requestBody.planCode)) {
    return NextResponse.json(INVALID_REQUEST, { status: 400 });
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/subscriptions`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: `saas_lead_session=${encodeURIComponent(session)}` }, body: JSON.stringify(requestBody), cache: "no-store", signal: controller.signal });
    const responseBody = await response.text();
    try {
      const parsed = JSON.parse(responseBody) as unknown;
      if (!isRecord(parsed)) return NextResponse.json(UPSTREAM_ERROR, { status: 502 });
      return NextResponse.json(parsed, { status: response.status });
    } catch {
      return NextResponse.json(UPSTREAM_ERROR, { status: 502 });
    }
  } catch {
    return NextResponse.json(UPSTREAM_ERROR, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
