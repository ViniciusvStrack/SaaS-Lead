export type ReturnsData = {
  viewerId: string;
  canDelegate: boolean;
  members: {userId:string; name:string;agent?:boolean}[];
  workload?:Record<string,{pending:number;overdue:number}>;
  items: {id:string;contactName:string;assigneeId:string;dueAt:string;note:string;version:number}[];
  version?: number;
};

export async function loadReturns(token?:string, id?:string): Promise<ReturnsData|null> {
  const base = process.env.API_BASE_URL;
  if (!base || !token) return null;
  try {
    const res = await fetch(base.replace(/\/$/,"")+"/opportunities/returns"+(id?"?opportunityId="+encodeURIComponent(id):""),{
      headers:{Cookie:"saas_lead_session="+encodeURIComponent(token)},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7000)
    });
    if(!res.ok) return null;
    const data = await res.json() as ReturnsData;
    if(!Array.isArray(data.members)||!Array.isArray(data.items)||!data.viewerId||
       data.items.some(i=>!Number.isFinite(Date.parse(i.dueAt)) || (id && i.id!==id)) ||
       (id && !Number.isInteger(data.version))) return null;
    return data;
  } catch { return null; }
}
