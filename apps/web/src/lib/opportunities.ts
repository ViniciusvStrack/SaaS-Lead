export interface OpportunityItem {
  id: string;
  contactName: string;
  type: string;
  priority: string;
  status: string;
  wonValue?: string | null;
  knownValue: string | null;
  evidence: string[];
  detectedAt?: string;
  suggestion?: {content: string; status: string} | null;
  ruleVersion: string;
}

export type OpportunitiesResult =
  | { status: "ready"; items: OpportunityItem[]; nextCursor?:string; older?:boolean }
  | { status: "unauthenticated" | "unavailable" };

export type OpportunityResult =
  | { status: "ready"; item: OpportunityItem }
  | { status: "unauthenticated" | "unavailable" | "not-found" };

function requestOptions(token: string): RequestInit {
  return { headers: { Cookie: `saas_lead_session=${encodeURIComponent(token)}` }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000) };
}

export async function loadOpportunities(token: string | undefined, baseUrl: string | undefined, fetcher: typeof fetch = fetch, after?:string): Promise<OpportunitiesResult> {
  if (!token) return { status: "unauthenticated" };
  if (!baseUrl) return { status: "unavailable" };
  try {
    const cursor = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
    if(after!==undefined && (typeof after!=="string" || !cursor.test(after))) return {status:"unavailable"};
    const response = await fetcher(baseUrl.replace(/\/$/,"")+"/opportunities"+(after?"?after="+after:""),requestOptions(token));
    if (response.status === 401) return { status: "unauthenticated" };
    if (!response.ok) return { status: "unavailable" };
    const body = await response.json() as { items?: OpportunityItem[]; nextCursor?:string };
    if(body.nextCursor!==undefined && (!cursor.test(body.nextCursor) || body.nextCursor===after)) return {status:"unavailable"};
    return Array.isArray(body.items) ? { status: "ready", items: body.items, ...(after?{older:true}:{}), ...(body.nextCursor?{nextCursor:body.nextCursor}:{}) } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}

export async function loadOpportunity(id: string, token: string | undefined, baseUrl: string | undefined, fetcher: typeof fetch = fetch): Promise<OpportunityResult> {
  if (!token) return { status: "unauthenticated" };
  if (!baseUrl) return { status: "unavailable" };
  try {
    const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/opportunities/${encodeURIComponent(id)}`, requestOptions(token));
    if (response.status === 401) return { status: "unauthenticated" };
    if (response.status === 404) return { status: "not-found" };
    if (!response.ok) return { status: "unavailable" };
    return { status: "ready", item: await response.json() as OpportunityItem };
  } catch {
    return { status: "unavailable" };
  }
}
