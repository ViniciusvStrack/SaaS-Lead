"use server";
import { cookies } from "next/headers";

type Match = {id:string; contactName:string; status:string; detectedAt:string};
export async function searchHistory(query:string, status:string, after?:string):Promise<{items:Match[];nextCursor?:string}|null>{
  const token=(await cookies()).get("saas_lead_session")?.value;
  const base=process.env.API_BASE_URL;
  if(!token || !base || typeof query!=="string" || query.length>100 || typeof status!=="string" ||
    (after!==undefined && typeof after!=="string")) return null;
  try {
    const response=await fetch(base.replace(/\/$/,"")+"/opportunities/search",{
      method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000),
      headers:{"Content-Type":"application/json",Cookie:"saas_lead_session="+encodeURIComponent(token)},
      body:JSON.stringify({query,status,after})
    });
    if(!response.ok) return null;
    const page=await response.json();
    if(!Array.isArray(page.items) || page.items.length>50 || (after && page.nextCursor===after)) return null;
    return page;
  } catch {return null;}
}
