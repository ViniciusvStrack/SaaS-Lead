import {it,expect,vi} from "vitest";
import {report} from "./analysis-cost.mjs";
const id="00000000-0000-4000-8000-000000000001";
const rate={provider:"demo",model:"example",input:"2.50",output:"10"};
const row={quantity:5,provider:"demo",model:"example",_sum:{inputTokens:1000000,outputTokens:250000},_min:{quantity:5,inputTokens:2,outputTokens:1},_count:{_all:3}};
const db=(...rows)=>({usageRecord:{groupBy:vi.fn().mockResolvedValue(rows)}});
it("isolates the billing period and computes exact contribution including losses",async()=>{
  const client=db(row);
  expect(await report(client,id,"2026-12",[rate],"6","2")).toMatchObject({analysisBRL:"5.000000",estimatedContributionBRL:"-1.000000"});
  expect(client.usageRecord.groupBy.mock.calls[0][0].where).toEqual({organizationId:id,metric:"ai.tokens",sourceType:"AIAnalysis",occurredAt:{gte:new Date("2026-12-01Z"),lt:new Date("2027-01-01Z")}});
});
it("distinguishes local rules from missing data and unpriced remote use",async()=>{
  const local={...row,provider:"local",model:"local-rules.v1"};
  expect((await report(db(local),id,"2026-01",[])).analysisBRL).toBe("0.000000");
  for(const client of [db(),db(local,row),db({...row,_min:{inputTokens:-1,outputTokens:1},model:"example"})]){
    expect(await report(client,id,"2026-01",[],"10","0")).toMatchObject({analysisBRL:null,estimatedContributionBRL:null});
  }
});
it("rejects ambiguous rates and incomplete costs",async()=>{
  await expect(report(db(),id,"2026-12",[rate,rate])).rejects.toThrow();
  await expect(report(db(),id,"2026-12",[],"20")).rejects.toThrow();
  await expect(report(db(),id,"2026-13",[])).rejects.toThrow();
});
it("withholds totals for a model with both metered and missing usage",async()=>{
 const missing={...row,_min:{quantity:0,inputTokens:0,outputTokens:0}};
 expect(await report(db(missing),id,"2026-12",[rate])).toMatchObject({analysisBRL:null,unpricedAnalyses:3});
});
