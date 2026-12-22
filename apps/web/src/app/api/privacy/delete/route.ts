import { forwardJson, sessionOrUnauthorized } from "../../_proxy";

export async function POST() {
  const auth = await sessionOrUnauthorized();
  if (auth.response) return auth.response;
  return forwardJson({ baseUrl: auth.baseUrl, session: auth.session, path: "/privacy/delete", method: "POST" });
}
