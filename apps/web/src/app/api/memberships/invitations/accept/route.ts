import { forwardJson, sessionOrUnauthorized } from "../../../_proxy";

export async function POST(request: Request) {
  const auth = await sessionOrUnauthorized();
  if (auth.response) return auth.response;
  return forwardJson({ baseUrl: auth.baseUrl, session: auth.session, path: "/memberships/invitations/accept", method: "POST", body: await request.text(), contentType: request.headers.get("content-type") ?? undefined });
}
