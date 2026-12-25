export interface Summary {
  lossReasons?:Array<{code:string;count:number}>;
  total:number; won:number; lost:number; active:number; priced:number;
  amount:string|null; overdue:number; unscheduled:number;
  review:Array<{id:string; contactName:string|null; timing:"missing"|"late"|"scheduled"}>;
}
export type Report = {status:"ready"; data:Summary} | {status:"unauthenticated"|"unavailable"};

export async function loadResults(token?:string, base?:string):Promise<Report>{
  if(!token) return {status:"unauthenticated"};
  if(!base) return {status:"unavailable"};
  try {
    const response=await fetch(base.replace(/\/$/,"")+"/opportunities/results",{
      headers:{Cookie:"saas_lead_session="+encodeURIComponent(token)}, cache:"no-store",
      redirect:"error", signal:AbortSignal.timeout(8000)
    });
    if(response.status===401) return {status:"unauthenticated"};
    if(!response.ok) return {status:"unavailable"};
    const data:Summary=await response.json();
    const {total,won,lost,active,priced,amount,overdue,unscheduled,review}=data;
    if(![total,won,lost,active,priced,overdue,unscheduled].every(n=>Number.isSafeInteger(n)&&n>=0)
      || won+lost+active>total || priced>won || overdue+unscheduled>active
      || (priced===0 ? amount!==null : typeof amount!=="string" || !/^\d+\.\d{2}$/.test(amount))
      || !Array.isArray(review) || review.length>5 || review.some(row=>typeof row.id!=="string" ||
        (row.contactName!==null && typeof row.contactName!=="string") ||
        !["late","missing","scheduled"].includes(row.timing))) return {status:"unavailable"};
    if(data.lossReasons!==undefined && (!Array.isArray(data.lossReasons) ||
      data.lossReasons.some(row=>typeof row.code!=="string" || !Number.isSafeInteger(row.count) || row.count<1) ||
      data.lossReasons.reduce((sum,row)=>sum+row.count,0)!==Math.min(lost,100))) return {status:"unavailable"};
    return {status:"ready",data};
  } catch { return {status:"unavailable"}; }
}
