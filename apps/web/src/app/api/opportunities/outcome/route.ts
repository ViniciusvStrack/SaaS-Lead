import {isLossReason} from "../../../../lib/loss";
import { cookies } from "next/headers";

export async function POST(request:Request) {
  if (request.headers.get("origin") !== new URL(process.env.VITRACY_WEB_ORIGIN || request.url).origin ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return new Response(null,{status:403});
  const token = (await cookies()).get("saas_lead_session")?.value;
  if (!token) return new Response(null,{status:401});
  const base = process.env.API_BASE_URL;
  if (!base) return new Response(null,{status:503});
  const data = await request.json().catch(()=>null);
  const {id,status,expectedStatus,lossReason,wonValue}=data??{};
  if(wonValue!==undefined && (status!=="WON" || typeof wonValue!=="string" || !/^\d{1,12}(\.\d{1,2})?$/.test(wonValue))) return new Response(null,{status:400});
  if(lossReason!==undefined && (status!=="LOST" || !isLossReason(lossReason))) return new Response(null,{status:400});
  const valid=(s:unknown)=>s==="OPEN"||s==="WON"||s==="LOST";
  if (typeof id!=="string" || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id)
    || !valid(status)||!valid(expectedStatus)||(status==="OPEN")===(expectedStatus==="OPEN")) return new Response(null,{status:400});
  try {
    const res=await fetch(base.replace(/\/$/,"")+"/opportunities/"+id+"/outcome",{
      method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000),
      headers:{Cookie:"saas_lead_session="+encodeURIComponent(token),"Content-Type":"application/json"},
      body:JSON.stringify({status,expectedStatus,lossReason,wonValue}),
    });
    return new Response(null,{status:res.ok?204:[400,401,403,404,409,429].includes(res.status)?res.status:502});
  } catch {return new Response(null,{status:502});}
}
