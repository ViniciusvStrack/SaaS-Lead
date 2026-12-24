import { cookies } from "next/headers";

export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(process.env.VITRACY_WEB_ORIGIN||request.url).origin ||
    request.headers.get("content-type")?.split(";")[0]!=="application/json") return new Response(null,{status:403});
  const token=(await cookies()).get("saas_lead_session")?.value;
  if(!token) return new Response(null,{status:401});
  const base=process.env.API_BASE_URL;
  if(!base) return new Response(null,{status:503});
  const {id,...input}=await request.json().catch(()=>null)??{};
  if(typeof id!=="string"||!/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id) ||
     Object.keys(input).some(k=>!["expectedVersion","assigneeId","dueAt","note","complete"].includes(k))) return new Response(null,{status:400});
  try{
    const res=await fetch(base.replace(/\/$/,"")+"/opportunities/"+id+"/return",{
      method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000),
      headers:{"Content-Type":"application/json",Cookie:"saas_lead_session="+encodeURIComponent(token)},
      body:JSON.stringify(input)
    });
    return new Response(null,{status:res.ok?204:[400,401,403,404,409,429].includes(res.status)?res.status:502});
  } catch {return new Response(null,{status:502});}
}
