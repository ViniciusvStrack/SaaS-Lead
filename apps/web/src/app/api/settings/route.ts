import { forwardJson, sessionOrUnauthorized } from "../_proxy";

async function forward(request: Request, method: "GET" | "PUT") {
  const auth = await sessionOrUnauthorized();
  if (auth.response) return auth.response;
  return forwardJson({ baseUrl: auth.baseUrl, session: auth.session, path: "/organizations/current/settings", method, ...(method === "PUT" ? { body: await request.text(), contentType: request.headers.get("content-type") ?? undefined } : {}) });
}

export async function GET(request: Request) { return forward(request, "GET"); }
export async function PUT(request: Request) { return forward(request, "PUT"); }
