import type { BusinessSettings } from "./settings";

export type Insights = {
  waiting?: { oldestMinutes:number; hourPlus:number; dayPlus:number; humanRequests:number };
  sample:number; pending:number; answered:number; medianMinutes:number|null;
  outboundCount:number; greetingPercent:number|null; questionPercent:number|null; averageLength:number|null;
  topics:{label:string;count:number}[];
};
export async function readProfile<T extends BusinessSettings|Insights>(token:string|undefined,path:"settings"|"service-insights"):Promise<T|null>{
  if(!token||!process.env.API_BASE_URL) return null;
  try{
    const r=await fetch(process.env.API_BASE_URL.replace(/\/$/,"")+"/organizations/current/"+path,{
      cache:"no-store",headers:{Cookie:"saas_lead_session="+encodeURIComponent(token)},redirect:"error",signal:AbortSignal.timeout(6000)
    });
    if(!r.ok)return null;
    const data=await r.json();
    if(path==="service-insights" ? !Array.isArray(data.topics) : !Number.isInteger(data.version))return null;
    return data;
  }catch{return null;}
}
