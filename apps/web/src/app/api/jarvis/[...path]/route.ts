import { cookies } from "next/headers";
import { NextResponse } from "next/server";

type Context = { params: Promise<{ path: string[] }> };
async function forward(request: Request, context: Context, method: "GET" | "POST" | "DELETE") {
  const baseUrl = process.env.API_BASE_URL; const session = (await cookies()).get("saas_lead_session")?.value;
  if (!baseUrl || !session) return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  const { path } = await context.params; const target = `${baseUrl.replace(/\/$/, "")}/jarvis/${path.map(encodeURIComponent).join("/")}${new URL(request.url).search}`;
  const response = await fetch(target, { method, headers: { Cookie: `saas_lead_session=${encodeURIComponent(session)}`, ...(method !== "GET" ? { "Content-Type": request.headers.get("content-type") ?? "application/json" } : {}) }, ...(method !== "GET" ? { body: await request.text() } : {}), cache: "no-store" });
  return new NextResponse(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" } });
}
export async function GET(request: Request, context: Context) { return forward(request, context, "GET"); }
export async function POST(request: Request, context: Context) { return forward(request, context, "POST"); }
export async function DELETE(request: Request, context: Context) { return forward(request, context, "DELETE"); }
