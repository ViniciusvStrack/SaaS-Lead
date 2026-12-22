import { forwardJson, sessionOrUnauthorized } from "../../_proxy";

type Context = { params: Promise<{ path: string[] }> };
async function forward(request: Request, context: Context, method: "GET" | "POST" | "DELETE") {
  const auth = await sessionOrUnauthorized();
  if (auth.response) return auth.response;
  const { path } = await context.params;
  if (path[0] === "metrics") return forwardJson({ baseUrl: auth.baseUrl, session: auth.session, path: `/analytics/product-metrics${new URL(request.url).search}`, method: "GET" });
  return forwardJson({ baseUrl: auth.baseUrl, session: auth.session, path: `/jarvis/${path.map(encodeURIComponent).join("/")}${new URL(request.url).search}`, method, ...(method !== "GET" ? { body: await request.text(), contentType: request.headers.get("content-type") ?? undefined } : {}) });
}
export async function GET(request: Request, context: Context) { return forward(request, context, "GET"); }
export async function POST(request: Request, context: Context) { return forward(request, context, "POST"); }
export async function DELETE(request: Request, context: Context) { return forward(request, context, "DELETE"); }
