const million = 1000000n;
const brl = micros => (micros < 0n ? "-" : "") + (micros < 0n ? -micros : micros).toString().padStart(7,"0").replace(/(\d{6})$/, ".$1");
function micros(value) {
  if (typeof value !== "string" || !/^\d{1,12}(\.\d{1,6})?$/.test(value)) throw Error("Use nonnegative decimal BRL strings");
  const [whole, fraction=""] = value.split(".");
  return BigInt(whole)*million + BigInt(fraction.padEnd(6,"0"));
}

export async function report(db, organizationId, month, rates, net, other) {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(organizationId??"") ||
      !/^20\d\d-(0[1-9]|1[0-2])$/.test(month??"")) throw Error("Expected organization UUID and YYYY-MM");
  if (!Array.isArray(rates)) throw Error("Rates must be an array");
  const prices = new Map();
  for (const rate of rates) {
    const key = JSON.stringify([rate.provider,rate.model]);
    if (typeof rate.provider!=="string" || typeof rate.model!=="string" || !rate.provider || !rate.model || prices.has(key)) throw Error("Invalid or duplicate rate");
    prices.set(key,[micros(rate.input),micros(rate.output)]);
  }
  const balance = net===undefined && other===undefined ? null : micros(net)-micros(other);
  const start = new Date(month+"-01T00:00:00Z");
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth()+1);
  const rows = await db.usageRecord.groupBy({
    by:["provider","model"], where:{organizationId,metric:"ai.tokens",sourceType:"AIAnalysis",occurredAt:{gte:start,lt:end}},
    _sum:{inputTokens:true,outputTokens:true},_min:{quantity:true,inputTokens:true,outputTokens:true},_count:{_all:true}
  });
  let total=0n, unknown=0;
  const breakdown = rows.map(row=>{
    const {provider,model}=row;
    const {inputTokens:i,outputTokens:o}=row._sum;
    const local=provider==="local" && model==="local-rules.v1";
    const rate=prices.get(JSON.stringify([provider,model]));
    const valid=[row._min.quantity,i,o,row._min.inputTokens,row._min.outputTokens].every(n=>Number.isSafeInteger(n)&&n>=0);
    const amount=!valid?null:local?0n:rate && row._min.quantity>0 && (i||o)?(BigInt(i)*rate[0]+BigInt(o)*rate[1]+500000n)/million:null;
    if(amount===null) unknown+=row._count._all;
    else total+=amount;
    return {provider,model,analyses:row._count._all,inputTokens:i,outputTokens:o,estimatedBRL:amount===null?null:brl(amount)};
  });
  const complete=rows.length>0 && unknown===0;
  return {organizationId,monthUTC:month,breakdown,unpricedAnalyses:unknown,
    analysisBRL:complete?brl(total):null,
    estimatedContributionBRL:complete && balance!==null?brl(balance-total):null};
}
